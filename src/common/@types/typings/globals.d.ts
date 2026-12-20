import { User as UserEntity } from "@entities";
import { Config as ConfigInterface } from "@lib/config/config.interface.js";
import type { I18nTranslations } from "@lib/i18n/i18n.types.js";
import { NextFunction, Request, Response } from "express";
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
  namespace Express {
    export interface Request {
      realIp?: string;
      idx?: string;
      ip: string;
      i18nLang?: string;
      ips: string[];
    }
    interface User extends UserEntity {}
  }

  export type Configs = ConfigInterface;

  // Using this allows is to quickly switch between express and fastify and others
  export type NestifyRequest = Request & { user?: UserEntity };
  export type NestifyResponse = Response;
  export type NestifyNextFunction = NextFunction;
}
