import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { hours, minutes, normalizeIp, ThrottlerModule } from "@nestjs/throttler";

/** The address the request body names, trimmed, lowercased and in Unicode NFC, or `''`. */
export function accountEmail(req: { body?: { email?: unknown } }): string {
  const email = req.body?.email;
  return typeof email === "string" ? email.trim().normalize("NFC").toLowerCase() : "";
}

@Module({
  exports: [ThrottlerModule],
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Configs, true>) => {
        const limit = Number(configService.get("throttle.limit", { infer: true }));
        const ttl = Number(configService.get("throttle.ttl", { infer: true }));

        return {
          ignoreUserAgents: [],
          throttlers: [
            // Per IP address, on every route.
            { name: "default", ttl, limit },
            // Per email and IP address, wherever the request body names an account.
            {
              name: "account",
              ttl: minutes(15),
              limit: 5,
              skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
              getTracker: (req) => `${accountEmail(req)}|${normalizeIp(req.ip)}`,
            },
            // Per user, on the chat route: counted by ChatThrottlerGuard, once the user is known.
            {
              name: "chat",
              ttl: hours(1),
              limit: 30,
              skipIf: (context) => !context.switchToHttp().getRequest().user,
              getTracker: (req) => req.user.id,
            },
          ],
        };
      },
    }),
  ],
})
export class NestThrottlerModule {}
