import { Roles } from "@common/@types/index.js";
import { Comment, Post, User } from "@entities";
import { AuthorizationModule, AuthorizationService } from "@nestjs/authorization";
import { Test } from "@nestjs/testing";

import { CommentPolicy } from "./comment.policy.js";
import { PostPolicy } from "./post.policy.js";
import { TagPolicy } from "./tag.policy.js";
import { UserPolicy } from "./user.policy.js";

describe("policies", () => {
  let authorizationService: AuthorizationService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        AuthorizationModule.forRoot({
          globalGuard: false,
          policies: [UserPolicy, PostPolicy, CommentPolicy, TagPolicy],
        }),
      ],
    }).compile();

    authorizationService = moduleRef.get(AuthorizationService);
  });

  const admin = new User({ id: 1, roles: [Roles.ADMIN] });
  const author = new User({ id: 2, roles: [Roles.AUTHOR] });
  const other = new User({ id: 3, roles: [Roles.AUTHOR] });

  describe("userPolicy", () => {
    it("does not let an author or a guest read, create or delete users", async () => {
      for (const user of [author, null]) {
        await expect(authorizationService.can(UserPolicy, "read", user)).resolves.toBe(false);
        await expect(authorizationService.can(UserPolicy, "create", user)).resolves.toBe(false);
        await expect(authorizationService.can(UserPolicy, "delete", user)).resolves.toBe(false);
      }
    });

    it("lets an admin read, create and delete users", async () => {
      await expect(authorizationService.can(UserPolicy, "read", admin)).resolves.toBe(true);
      await expect(authorizationService.can(UserPolicy, "create", admin)).resolves.toBe(true);
      await expect(authorizationService.can(UserPolicy, "delete", admin)).resolves.toBe(true);
    });

    it("lets a user update only their own profile", async () => {
      await expect(authorizationService.can(UserPolicy, "update", author, author)).resolves.toBe(
        true,
      );
      await expect(authorizationService.can(UserPolicy, "update", author, other)).resolves.toBe(
        false,
      );
    });

    it("lets an admin update any profile", async () => {
      await expect(authorizationService.can(UserPolicy, "update", admin, other)).resolves.toBe(
        true,
      );
    });
  });

  describe("postPolicy", () => {
    const ownPost = new Post({ author, id: 10 });
    const foreignPost = new Post({ author: other, id: 11 });

    it("lets any authenticated user create a post, but not a guest", async () => {
      await expect(authorizationService.can(PostPolicy, "create", author)).resolves.toBe(true);
      await expect(authorizationService.can(PostPolicy, "create", null)).resolves.toBe(false);
    });

    it("lets an author update and delete their own post", async () => {
      await expect(authorizationService.can(PostPolicy, "update", author, ownPost)).resolves.toBe(
        true,
      );
      await expect(authorizationService.can(PostPolicy, "delete", author, ownPost)).resolves.toBe(
        true,
      );
    });

    it("does not let an author update or delete another's post", async () => {
      await expect(
        authorizationService.can(PostPolicy, "update", author, foreignPost),
      ).resolves.toBe(false);
      await expect(
        authorizationService.can(PostPolicy, "delete", author, foreignPost),
      ).resolves.toBe(false);
    });

    it("lets an admin update and delete any post", async () => {
      await expect(
        authorizationService.can(PostPolicy, "update", admin, foreignPost),
      ).resolves.toBe(true);
      await expect(
        authorizationService.can(PostPolicy, "delete", admin, foreignPost),
      ).resolves.toBe(true);
    });
  });

  describe("commentPolicy", () => {
    const ownComment = new Comment({ author, id: 12 });
    const foreignComment = new Comment({ author: other, id: 13 });

    it("lets only an admin create a comment", async () => {
      await expect(authorizationService.can(CommentPolicy, "create", admin)).resolves.toBe(true);
      await expect(authorizationService.can(CommentPolicy, "create", author)).resolves.toBe(false);
    });

    it("lets an author update and delete their own comment", async () => {
      await expect(
        authorizationService.can(CommentPolicy, "update", author, ownComment),
      ).resolves.toBe(true);
      await expect(
        authorizationService.can(CommentPolicy, "delete", author, ownComment),
      ).resolves.toBe(true);
    });

    it("does not let an author update or delete another's comment", async () => {
      await expect(
        authorizationService.can(CommentPolicy, "update", author, foreignComment),
      ).resolves.toBe(false);
      await expect(
        authorizationService.can(CommentPolicy, "delete", author, foreignComment),
      ).resolves.toBe(false);
    });

    it("lets an admin update and delete any comment", async () => {
      await expect(
        authorizationService.can(CommentPolicy, "update", admin, foreignComment),
      ).resolves.toBe(true);
      await expect(
        authorizationService.can(CommentPolicy, "delete", admin, foreignComment),
      ).resolves.toBe(true);
    });
  });

  describe("tagPolicy", () => {
    it("lets only an admin mutate tags", async () => {
      for (const ability of ["create", "update", "delete"] as const) {
        await expect(authorizationService.can(TagPolicy, ability, admin)).resolves.toBe(true);
        await expect(authorizationService.can(TagPolicy, ability, author)).resolves.toBe(false);
      }
    });
  });
});
