/* The `export {};` statement is used to indicate that the file is a module and exports nothing. It is
often used in TypeScript files that only contain type declarations or interfaces, without any actual
code or exports. This statement ensures that the file is treated as a module and not as a script. */
export {};

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      APP_PORT: number;
      APP_PREFIX: string;
      APP_NAME: string;
      NODE_ENV:
        | "dev"
        | "development"
        | "stage"
        | "staging"
        | "test"
        | "testing"
        | "prod"
        | "production";
      API_URL: string;
      CLIENT_URL: string;
      SWAGGER_USER: string;
      ALLOWED_ORIGINS?: string;
      SWAGGER_PASSWORD: string;

      DB_HOST: string;
      DB_PORT: number;
      DB_USERNAME: string;
      DB_PASSWORD: string;
      DB_DATABASE: string;

      // Seeding credential, passed on the command line (see justfile), never logged.
      USER_PASSWORD: string;

      ENC_IV: string;
      ENC_KEY: string;

      JWT_ACCESS_EXPIRY: string;
      JWT_REFRESH_EXPIRY: string;
      JWT_SECRET: string;

      MAIL_HOST: string;
      MAIL_PASSWORD: string;
      MAIL_USERNAME: string;
      MAIL_PORT: number;
      MAIL_SERVER: string;
      MAIL_PREVIEW_EMAIL: boolean;
      MAIL_SENDER_EMAIL: string;
      MAIL_TEMPLATE_DIR: string;

      CLOUDINARY_CLOUD_NAME: string;
      CLOUDINARY_API_KEY: string;
      CLOUDINARY_API_SECRET: string;

      REDIS_TTL: number;
      REDIS_HOST: string;
      REDIS_PASSWORD: string;
      REDIS_USERNAME: string;
      REDIS_PORT: number;

      RABBITMQ_URI: string;
      RABBITMQ_DEFAULT_PREFETCH: number;

      STRIPE_API_KEY: string;
      STRIPE_ACCOUNT: string;
      STRIPE_CONNECT: string;

      TWILIO_ACCOUNT_SID: string;
      TWILIO_AUTH_TOKEN: string;
      TWILIO_FROM: string;

      MINIO_HOST: string;
      MINIO_PORT: string;
      MINIO_ACCESS_KEY: string;
      MINIO_SECRET_KEY: string;
      MINIO_USE_SSL: string;

      GOOGLE_CLIENT_ID: string;
      GOOGLE_CLIENT_SECRET: string;
      GOOGLE_CALLBACK_URL: string;

      FACEBOOK_CLIENT_ID: string;
      FACEBOOK_CLIENT_SECRET: string;
      FACEBOOK_CALLBACK_URL: string;

      THROTTLE_LIMIT: string;
      THROTTLE_TTL: number;

      RESILIENCE_TIMEOUT_MS: number;
      RESILIENCE_RETRY_ATTEMPTS: number;
      RESILIENCE_BREAKER_FAILURE_RATE: number;
      RESILIENCE_BREAKER_MINIMUM_CALLS: number;
      RESILIENCE_BREAKER_OPEN_MS: number;
      RESILIENCE_UPLOAD_MAX_CONCURRENT: number;
      RESILIENCE_UPLOAD_MAX_QUEUE: number;

      // Prefix applied to every cache key as `<namespace>::<key>`, so clearing the cache is
      // scoped to this app instead of the whole redis database.
      REDIS_NAMESPACE?: string;

      // Optional @nestjs/observe credentials, mapped by the observe config.
      OBSERVE_APP_KEY?: string;
      OBSERVE_APP_SECRET?: string;
    }
  }
}
