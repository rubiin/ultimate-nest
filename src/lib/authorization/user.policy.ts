import { Roles } from "@common/@types/index.js";
import { User } from "@entities";
import { Policy, type PolicyBefore } from "@nestjs/authorization";

const isAdmin = (user: User | null) => user?.roles?.includes(Roles.ADMIN) ?? false;

@Policy()
export class UserPolicy implements PolicyBefore<User> {
  /** Admins pass every check below. */
  before(user: User | null) {
    return isAdmin(user) ? true : undefined;
  }

  /** The user directory is not a public feature: only admins may browse it. */
  read(_user: User | null) {
    return false;
  }

  create(_user: User | null) {
    return false;
  }

  /** A user may edit their own profile; admins get through in before(). */
  update(user: User | null, target: User) {
    return !!user && target.id === user.id;
  }

  delete(_user: User | null) {
    return false;
  }
}
