import process from "node:process";

import { OptimisticLockFilter, QueryFailedFilter } from "@common/filters/index.js";
import { AppUtils, HelperService } from "@common/helpers/index.js";
import { ObserveInstrument } from "@lib/observe.module.js";
import { InternalDisabledLogger } from "@lib/pino/internal.logger.js";
import { Logger as NestLogger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestNodeApplication, NodeAdapter } from "@nestjs/platform-node";
import chalk from "chalk";
import { useContainer } from "class-validator";
import compression from "compression";
import { Logger, LoggerErrorInterceptor } from "nestjs-pino";
import qs from "qs";

import { AppModule } from "./modules/app.module.js";
import { SocketIOAdapter } from "./socket-io.adapter.js";
import "@total-typescript/ts-reset";

declare const module: {
  hot: { accept: () => void; dispose: (argument: () => Promise<void>) => void };
};

// Nest's own logger: nestjs-pino's `Logger` is container-provided and cannot be constructed
// directly, so the module-level bootstrap logger has to come from `@nestjs/common`.
const logger = new NestLogger("Bootstrap");

async function bootstrap() {
  // Read per request, so it can be set from ConfigService before `listen()`.
  let trustProxyHops = 0;

  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter({
      querystringParser: (str) => qs.parse(str),
      trustProxy: (_address, hop) => hop < trustProxyHops,
    }),
    {
      snapshot: true,
      logger: new InternalDisabledLogger(),
      // Own parsers are registered below with an explicit limit.
      bodyParser: false,
      routeConflictPolicy: { duplicate: "warn", shadow: "warn" },
      routeResolutionStrategy: "specificity",
      instrument: ObserveInstrument,
    },
  );

  // `InternalDisabledLogger` is only the bootstrap logger; without this, every service
  // `Logger.log` kept writing to stdout while requests went to the Pino files.
  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService<Configs, true>);

  // =========================================================
  // configure swagger
  // =========================================================

  if (!HelperService.isProd()) AppUtils.setupSwagger(app, configService);

  // ======================================================
  // security and middlewares
  // ======================================================

  // Trusting every hop makes `request.ips[0]` attacker-controlled, and the throttler keys
  // on it. 0 means "no proxy in front", so the socket address is used.
  trustProxyHops = configService.get("app.trustProxyHops", { infer: true });
  const maxBodySize = configService.get("app.maxBodySize", { infer: true });

  app.useBodyParser("json", { limit: maxBodySize });
  app.useBodyParser("urlencoded", { extended: true, limit: maxBodySize });

  // In production the reverse proxy owns compression, security headers and CORS.
  if (!HelperService.isProd()) {
    app.use(compression());
    app.useSecurityHeaders();
    const allowedOrigins = configService.get("app.allowedOrigins", { infer: true }) ?? [];

    app.enableCors({
      credentials: true,
      methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
      maxAge: 3600,
      // An unset list blocks cross-origin rather than falling back to "*", which
      // `credentials: true` forbids anyway.
      origin: allowedOrigins,
    });
  }

  // =====================================================
  // configure global pipes, filters, interceptors
  // =====================================================

  const globalPrefix = configService.get("app.prefix", { infer: true });

  app.setGlobalPrefix(globalPrefix);
  // Prefix versioning is configured globally; breaking changes should bump APP_PREFIX and
  // announce deprecation on the old prefix via release notes. No per-route URI versioning here.

  app.useGlobalFilters(new QueryFailedFilter(), new OptimisticLockFilter());

  app.useGlobalInterceptors(new LoggerErrorInterceptor());

  // =========================================================
  // configure socket
  // =========================================================

  const redisIoAdapter = new SocketIOAdapter(app, configService);

  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  // =========================================================
  // configure shutdown hooks
  // =========================================================

  // `AppUtils.killAppWithGrace` owns the signal handling. Enabling Nest's hooks as well
  // would register a second listener pair and close the app twice per signal.
  AppUtils.killAppWithGrace(app);

  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  if (typeof module !== "undefined" && module.hot) {
    module.hot.accept();
    module.hot.dispose(async () => app.close());
  }

  const port = process.env.PORT ?? configService.get("app.port", { infer: true })!;

  await app.listen(port);

  const appUrl = `http://localhost:${port}/${globalPrefix}`;

  logger.log(`==========================================================`);
  logger.log(`🚀 Application is running on: ${chalk.green(appUrl)}`);

  logger.log(`==========================================================`);
  logger.log(
    `🚦 Accepting request only from: ${chalk.green(
      `${configService.get("app.allowedOrigins", { infer: true })?.join(", ") || "no origins"}`,
    )}`,
  );

  if (!HelperService.isProd()) {
    const swaggerUrl = `http://localhost:${port}/doc`;
    logger.log(`==========================================================`);
    logger.log(`📑 Swagger is running on: ${chalk.green(swaggerUrl)}`);
  }
}

// `.catch()` rather than `try/catch` around an un-awaited IIFE, which lets the rejection escape.
bootstrap().catch((error) => {
  logger.error(error);
  process.exit(1);
});

// Errors that escape the bootstrap path would otherwise terminate the process with only a
// stack trace on stderr; route them through the configured logger before exiting.
process.on("unhandledRejection", (reason) => {
  logger.error(reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  logger.error(error);
  process.exit(1);
});
