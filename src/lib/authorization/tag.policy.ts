import { Roles } from "@common/@types/index.js";
import { User } from "@entities";
import { Policy, type PolicyBefore } from "@nestjs/authorization";

const isAdmin = (user: User | null) => user?.roles?.includes(Roles.ADMIN) ?? false;

@Policy()
export class TagPolicy implements PolicyBefore<User> {
  /** Admins pass every check below. */
  before(user: User | null) {
    return isAdmin(user) ? true : undefined;
  }

  create(_user: User | null) {
    return false;
  }

  update(_user: User | null) {
    return false;
  }

  delete(_user: User | null) {
    return false;
  }
}
