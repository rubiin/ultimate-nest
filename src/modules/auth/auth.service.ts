import type { AuthenticationResponse } from "@common/@types/index.js";
import { BaseRepository } from "@common/database/index.js";
import { User } from "@entities";
import { translate } from "@lib/i18n/index.js";
import { InjectRepository } from "@mikro-orm/nestjs";
import {
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  SignInService,
  TokenService,
  type TokenPair,
} from "@nestjs/authentication";
import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";

import { ChangePasswordDto, ResetPasswordDto, UserLoginDto } from "./dtos/index.js";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly signInService: SignInService,
  ) {}

  async login(dto: UserLoginDto): Promise<AuthenticationResponse> {
    const user = await this.userRepository.findOne(
      { email: dto.email },
      { populate: ["password"] },
    );
    const valid = await this.passwordHasher.verify(dto.password ?? "", user?.password);

    if (!user || !valid || !user.isActive) {
      throw new UnauthorizedException(translate("exception.invalidCredentials"));
    }

    const secondFactor =
      dto.code || dto.recoveryCode ? { code: dto.code, recoveryCode: dto.recoveryCode } : undefined;
    const tokens = await this.tokenService.issue(String(user.id), {
      method: "password",
      secondFactor,
    });

    await this.userRepository.nativeUpdate({ id: user.id }, { lastLogin: new Date() });

    return {
      ...tokens,
      user: { id: user.id, idx: user.idx },
    };
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken);
  }

  async logout(refreshToken?: string): Promise<void> {
    if (refreshToken) await this.tokenService.revoke(refreshToken);
    await this.signInService.signOut();
  }

  async logoutAll(user: User): Promise<void> {
    await this.signInService.signOutEverywhere(String(user.id));
  }

  forgotPassword(email: string): { message: string } {
    this.passwordResetService.request(email);

    return { message: translate("exception.forgotPasswordSent") };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const result = await this.passwordResetService.reset(dto.token, dto.password);

    if (!result) throw new BadRequestException(translate("exception.invalidResetToken"));

    return { message: translate("exception.passwordReset") };
  }

  async changePassword(dto: ChangePasswordDto, user: User): Promise<User> {
    const userDetails = await this.userRepository.findOne(
      { id: user.id },
      { populate: ["password"] },
    );

    if (
      !userDetails ||
      !(await this.passwordHasher.verify(dto.oldPassword, userDetails.password))
    ) {
      throw new BadRequestException(translate("exception.invalidCredentials"));
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);
    await this.userRepository.nativeUpdate({ id: user.id }, { password: passwordHash });
    await this.signInService.signOutEverywhere(String(user.id));

    return userDetails;
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const verified = await this.emailVerificationService.verify(token);

    if (!verified) throw new BadRequestException(translate("exception.invalidVerificationToken"));

    return { message: translate("exception.emailVerified") };
  }
}
