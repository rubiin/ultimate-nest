import { Protocol, Referral, User } from "@entities";
import { AmqpConnection } from "@golevelup/nestjs-rabbitmq";
import { UserPolicy } from "@lib/authorization/index.js";
import { EntityManager } from "@mikro-orm/core";
import { getRepositoryToken } from "@mikro-orm/nestjs";
import { PostgreSqlDriver } from "@mikro-orm/postgresql";
import {
  mockAmqConnection,
  mockAuthorizationService,
  mockCloudinaryService,
  mockConfigService,
  mockEm,
  mockFile,
  mockMailService,
  mockProtocolRepo,
  mockReferralRepo,
  mockResilienceService,
  mockUserRepo,
  mockedUser,
  trackMockTransaction,
} from "@mocks";
import { EmailVerificationService } from "@nestjs/authentication";
import { AuthorizationService } from "@nestjs/authorization";
import { NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Mailer } from "@nestjs/mail";
import { ResilienceService } from "@nestjs/resilience";
import { Test, TestingModule } from "@nestjs/testing";
import { CloudinaryService } from "nestjs-cloudinary";
import { lastValueFrom, of } from "rxjs";

import { UserService } from "./user.service.js";

describe("userService", () => {
  let service: UserService;
  const user = { id: 1 } as User;
  const emailVerificationService = {
    send: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(mockAuthorizationService.authorize).mockResolvedValue(undefined);

    mockUserRepo.findOne.mockImplementation((async (options: { idx?: string }) =>
      Promise.resolve({ ...mockedUser, idx: options.idx })) as never);

    mockEm.persist.mockReturnValue(mockEm);
    mockEm.flush.mockResolvedValue(undefined);
    mockCloudinaryService.uploadFile.mockResolvedValue({ url: "https://cdn/avatar.png" } as never);
    mockAmqConnection.publish.mockResolvedValue(undefined as never);
    mockUserRepo.getEntityManager.mockReturnValue(mockEm as never);
    mockUserRepo.cursorPagination.mockReturnValue(of({ data: [], meta: { total: 0 } }) as never);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(Referral), useValue: mockReferralRepo },
        { provide: getRepositoryToken(Protocol), useValue: mockProtocolRepo },
        { provide: EmailVerificationService, useValue: emailVerificationService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: AmqpConnection, useValue: mockAmqConnection },
        { provide: CloudinaryService, useValue: mockCloudinaryService },
        { provide: Mailer, useValue: mockMailService },
        {
          provide: EntityManager<PostgreSqlDriver>,
          useValue: mockEm as unknown as EntityManager<PostgreSqlDriver>,
        },
        { provide: ResilienceService, useValue: mockResilienceService },
        { provide: AuthorizationService, useValue: mockAuthorizationService },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("should findOne", async () => {
    const result = await lastValueFrom(service.findOne("userId"));
    expect(result).toStrictEqual({ ...mockedUser, idx: "userId" });
  });

  it("should create user and send verification email", async () => {
    mockUserRepo.create.mockImplementation(((dto: Record<string, unknown>) => ({
      ...dto,
      id: 1,
    })) as never);

    const result = await lastValueFrom(service.create({ ...mockedUser, files: mockFile } as never));

    expect(result).toMatchObject({ ...mockedUser, avatar: "https://cdn/avatar.png" });
    expect(emailVerificationService.send).toHaveBeenCalledWith({
      email: mockedUser.email,
      id: "1",
    });
  });

  it("should upload before persisting and publish after", async () => {
    mockUserRepo.create.mockImplementation(((dto: Record<string, unknown>) => ({
      ...dto,
      id: 1,
    })) as never);
    const inTransaction = trackMockTransaction();
    const calls: [string, boolean][] = [];
    mockCloudinaryService.uploadFile.mockImplementation((async () => {
      calls.push(["uploadFile", inTransaction()]);
      return { url: "https://cdn/avatar.png" };
    }) as never);
    mockEm.flush.mockImplementation((async () => {
      calls.push(["flush", inTransaction()]);
    }) as never);
    mockAmqConnection.publish.mockImplementation((async () => {
      calls.push(["publish", inTransaction()]);
    }) as never);

    await lastValueFrom(service.create({ ...mockedUser, files: mockFile } as never));

    expect(calls).toStrictEqual([
      ["uploadFile", false],
      ["flush", false],
      ["publish", false],
    ]);
  });

  it("should edit user", async () => {
    const result = await lastValueFrom(
      service.update("userId", { firstName: "updated" }, user, mockFile as never),
    );
    expect(result).toMatchObject({
      ...mockedUser,
      avatar: "https://cdn/avatar.png",
      firstName: "updated",
      idx: "userId",
    });
    expect(mockAuthorizationService.authorize).toHaveBeenCalledWith(
      UserPolicy,
      "update",
      user,
      expect.objectContaining({ idx: "userId" }),
    );
  });

  it("should 404 when the user to remove no longer exists", async () => {
    mockUserRepo.findOne.mockResolvedValue(null as never);
    await expect(lastValueFrom(service.remove("ghost"))).rejects.toBeInstanceOf(NotFoundException);
  });
});
