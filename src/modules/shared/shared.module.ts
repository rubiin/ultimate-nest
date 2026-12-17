import process from "node:process";

import { CustomThrottlerGuard } from "@common/guards/index.js";
import { AppUtils } from "@common/helpers/index.js";
import { ClearCacheInterceptor, HttpCacheInterceptor } from "@common/interceptors/index.js";
import { CommentPolicy, PostPolicy, TagPolicy, UserPolicy } from "@lib/authorization/index.js";
import {
  NestCacheModule,
  NestCloudinaryModule,
  NestConfigModule,
  NestHttpModule,
  NestI18nModule,
  NestJwtModule,
  NestMailModule,
  NestObserveModule,
  NestPinoModule,
  NestRabbitModule,
  NestResilienceModule,
  NestThrottlerModule,
  OrmModule,
} from "@lib/index.js";
import { AuthenticationModule, google, type JwsAlgorithm } from "@nestjs/authentication";
import { AuthorizationModule } from "@nestjs/authorization";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { I18nValidationPipe } from "@nestjs/i18n";
import { ScheduleModule } from "@nestjs/schedule";

@Module({
  imports: [
    // Config first: every other module below reads its options from it.
    NestConfigModule,
    NestObserveModule,
    NestResilienceModule,
    NestMailModule,
    NestPinoModule,
    NestI18nModule,
    NestCloudinaryModule,
    NestCacheModule,
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configs, true>) => {
        const clientUrl = config.get("app.clientUrl", { infer: true });
        const apiUrl = config.get("app.url", { infer: true });
        const prefix = config.get("app.prefix", { infer: true });
        const secret = config.get("jwt.secret", { infer: true });

        return {
          accessToken: {
            alg: config.get("jwt.algorithm", { infer: true }) as JwsAlgorithm,
            audience: "nestify",
            issuer: "nestify",
            key: secret,
            ttl: config.get("jwt.accessExpiry", { infer: true }),
          },
          allowInMemoryStorage: true,
          emailVerification: {
            url: `${clientUrl}/verify-email`,
          },
          mfa: {
            encryption: { keys: [process.env.ENC_KEY ?? secret] },
            issuer: config.get("app.name", { infer: true }),
          },
          oidc: {
            callbackUrl: `${apiUrl}/${prefix}/auth/:provider/callback`,
            providers: {
              facebook: {
                authorizationEndpoint: "https://www.facebook.com/v19.0/dialog/oauth",
                clientId: config.get("facebookOauth.clientId", { infer: true }),
                clientSecret: config.get("facebookOauth.secret", { infer: true }),
                kind: "oauth2",
                profile: (userinfo: {
                  email?: string;
                  id?: string;
                  name?: string;
                  picture?: { data?: { url?: string } };
                }) => ({
                  claims: { ...userinfo },
                  email: userinfo.email,
                  emailVerified: Boolean(userinfo.email),
                  name: userinfo.name,
                  picture: userinfo.picture?.data?.url,
                  provider: "facebook",
                  subject: String(userinfo.id ?? ""),
                }),
                scopes: ["email", "public_profile"],
                tokenEndpoint: "https://graph.facebook.com/v19.0/oauth/access_token",
                userinfoEndpoint: "https://graph.facebook.com/me?fields=id,name,email,picture",
              },
              google: google({
                clientId: config.get("googleOauth.clientId", { infer: true }),
                clientSecret: config.get("googleOauth.secret", { infer: true }),
              }),
            },
            redirectAfterLogin: `${clientUrl}/auth/oauth/callback`,
          },
          passwordReset: {
            url: `${clientUrl}/reset-password`,
          },
          refreshToken: {
            ttl: config.get("jwt.refreshExpiry", { infer: true }),
          },
        };
      },
    }),
    // `Auth()` lists `AuthorizationGuard` after the global authentication guard so the policies see the
    // authenticated user; a global guard would run first and read every caller as a guest.
    AuthorizationModule.forRoot({
      globalGuard: false,
      policies: [UserPolicy, PostPolicy, CommentPolicy, TagPolicy],
    }),
    NestThrottlerModule,
    NestRabbitModule,
    NestHttpModule,
    NestJwtModule,
    OrmModule,
    ScheduleModule.forRoot(),
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new I18nValidationPipe(AppUtils.validationPipeOptions()),
    },
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpCacheInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ClearCacheInterceptor,
    },
  ],
})
export class SharedModule {}
