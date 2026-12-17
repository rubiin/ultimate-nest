import { Roles } from "@common/@types/index.js";
import { Post, User } from "@entities";
import { Policy, type PolicyBefore } from "@nestjs/authorization";

const isAdmin = (user: User | null) => user?.roles?.includes(Roles.ADMIN) ?? false;

@Policy()
export class PostPolicy implements PolicyBefore<User> {
  /** Admins pass every check below. */
  before(user: User | null) {
    return isAdmin(user) ? true : undefined;
  }

  /** Any authenticated user may create a post; ownership applies to update/delete only. */
  create(user: User | null) {
    return user !== null;
  }

  update(user: User | null, post: Post) {
    return !!user && post.author.id === user.id;
  }

  delete(user: User | null, post: Post) {
    return !!user && post.author.id === user.id;
  }
}
