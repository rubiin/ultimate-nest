import process from "node:process";

import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";

import { configValidationSchema } from "./config.validation.js";
import {
  app,
  cloudinary,
  database,
  facebookOauth,
  googleOauth,
  jwt,
  mail,
  minio,
  observe,
  rabbitmq,
  redis,
  resilience,
  storage,
  stripe,
  throttle,
  twilio,
} from "./configs/index.js";

@Module({
  exports: [ConfigService],
  imports: [
    ConfigModule.forRoot({
      cache: true,
      envFilePath: [`${process.cwd()}/env/.env.${process.env.NODE_ENV}`],
      expandVariables: true,
      isGlobal: true,
      load: [
        app,
        jwt,
        database,
        mail,
        redis,
        cloudinary,
        rabbitmq,
        throttle,
        resilience,
        googleOauth,
        facebookOauth,
        stripe,
        twilio,
        minio,
        observe,
        storage,
      ],
      validationSchema: configValidationSchema,
    }),
  ],
  providers: [ConfigService],
})
export class NestConfigModule {}
