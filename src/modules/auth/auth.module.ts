import { UserModule } from "@modules/user/user.module.js";
import { Module } from "@nestjs/common";

import { AuthController } from "./auth.controller.js";
import {
  EmailVerificationEmailHandler,
  OidcUserResolver,
  PasswordResetEmailHandler,
} from "./auth.handlers.js";
import { JwtAuthProvider, SessionAuthProvider } from "./auth.providers.js";
import { AuthService } from "./auth.service.js";
import { MikroOrmAuthenticationStore } from "./mikro-orm-authentication.store.js";

@Module({
  controllers: [AuthController],
  exports: [AuthService],
  imports: [UserModule],
  providers: [
    AuthService,
    JwtAuthProvider,
    SessionAuthProvider,
    PasswordResetEmailHandler,
    EmailVerificationEmailHandler,
    OidcUserResolver,
    MikroOrmAuthenticationStore,
  ],
})
export class AuthModule {}
