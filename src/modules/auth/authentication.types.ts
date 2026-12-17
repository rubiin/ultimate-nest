import type { User } from "@entities";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: User;
  }
}
