import { Roles } from "@common/@types/index.js";
import { Comment, User } from "@entities";
import { Policy, type PolicyBefore } from "@nestjs/authorization";

const isAdmin = (user: User | null) => user?.roles?.includes(Roles.ADMIN) ?? false;

@Policy()
export class CommentPolicy implements PolicyBefore<User> {
  /** Admins pass every check below. */
  before(user: User | null) {
    return isAdmin(user) ? true : undefined;
  }

  create(_user: User | null) {
    return false;
  }

  update(user: User | null, comment: Comment) {
    return !!user && comment.author.id === user.id;
  }

  delete(user: User | null, comment: Comment) {
    return !!user && comment.author.id === user.id;
  }
}
