import { CustomThrottlerGuard } from "@common/guards/index.js";
import { AppUtils } from "@common/helpers/index.js";
import { ClearCacheInterceptor, HttpCacheInterceptor } from "@common/interceptors/index.js";
import {
  NestCacheModule,
  NestCaslModule,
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
import { Module } from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { I18nValidationPipe } from "@nestjs/i18n";
import { ScheduleModule } from "@nestjs/schedule";

@Module({
  imports: [
    // Config first: every other module below reads its options from it.
    NestConfigModule,
    NestObserveModule,
    // Registers one app-wide interceptor. Early in the list so it wraps the
    // cache interceptors below; ordering is not load-bearing here, since the
    // only retries are on GETs and those interceptors split GET (cache) from
    // non-GET (clear).
    NestResilienceModule,
    NestMailModule,
    NestPinoModule,
    NestI18nModule,
    NestCloudinaryModule,
    NestCacheModule,
    NestCaslModule,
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
