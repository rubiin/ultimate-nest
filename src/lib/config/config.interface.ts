import type { ConfigType } from "@nestjs/config";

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
  stripe,
  throttle,
  twilio,
  storage,
} from "./configs/index.js";

export interface Config {
  app: ConfigType<typeof app>;
  cloudinary: ConfigType<typeof cloudinary>;
  database: ConfigType<typeof database>;
  facebookOauth: ConfigType<typeof facebookOauth>;
  googleOauth: ConfigType<typeof googleOauth>;
  jwt: ConfigType<typeof jwt>;
  redis: ConfigType<typeof redis>;
  mail: ConfigType<typeof mail>;
  rabbitmq: ConfigType<typeof rabbitmq>;
  resilience: ConfigType<typeof resilience>;
  stripe: ConfigType<typeof stripe>;
  throttle: ConfigType<typeof throttle>;
  twilio: ConfigType<typeof twilio>;
  minio: ConfigType<typeof minio>;
  observe: ConfigType<typeof observe>;
  storage: ConfigType<typeof storage>;
}
