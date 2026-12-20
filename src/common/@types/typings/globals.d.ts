import { User as UserEntity } from "@entities";
import { Config as ConfigInterface } from "@lib/config/config.interface.js";
import type { I18nTranslations } from "@lib/i18n/i18n.types.js";
import type { NodeRequest, NodeResponse } from "@nestjs/platform-node";
/* The `export {};` statement is used to indicate that the file is a module and exports nothing. It is
often used in TypeScript files that only contain type declarations or interfaces, without any actual
code or exports. This statement ensures that the file is treated as a module and not as a script. */
export {};

declare module "@nestjs/i18n" {
  interface I18nTypes {
    translations: I18nTranslations;
  }
}

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: UserEntity;
  }
}

declare global {
  export type Configs = ConfigInterface;

  // Request fields added by middlewares and the auth layer on top of the adapter's request.
  export type NestifyRequest = NodeRequest & {
    i18nLang?: string;
    idx?: string;
    realIp?: string;
    user?: UserEntity;
  };
  export type NestifyResponse = NodeResponse;
  export type NestifyNextFunction = (error?: unknown) => void;
}
