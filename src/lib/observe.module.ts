import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { createObserveModule } from "@nestjs/observe";

// Created once here, so the root module (forRoot options) and main.ts (the
// `instrument` hook) share the same pair.
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  exports: [ObserveModule],
  imports: [
    ObserveModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Configs, true>) => ({
        // serviceId identifies the app in the dashboard; the credentials are
        // configured through the observe config.
        serviceId: configService.getOrThrow("app.name", { infer: true }),
        appKey: configService.get("observe.appKey", { infer: true }),
        appSecret: configService.get("observe.appSecret", { infer: true }),
      }),
    }),
  ],
})
export class NestObserveModule {}
