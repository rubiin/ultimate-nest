import { IS_PUBLIC_KEY_META, SWAGGER_API_SECURITY_KEY_META } from "@common/constant/index.js";
import { Public as AuthenticationPublic } from "@nestjs/authentication";
import { applyDecorators, SetMetadata } from "@nestjs/common";

/**
 * Marks a route public for both the authentication guard and Swagger security filtering.
 */
const publicAuthMiddleware = SetMetadata(IS_PUBLIC_KEY_META, true);
const publicAuthSwagger = SetMetadata(SWAGGER_API_SECURITY_KEY_META, [IS_PUBLIC_KEY_META]);

export const Public = () =>
  applyDecorators(AuthenticationPublic(), publicAuthSwagger, publicAuthMiddleware);
