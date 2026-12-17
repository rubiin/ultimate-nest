import { API_UNAUTHORISED_RESPONSE } from "@common/constant/index.js";
import { AuthorizationGuard } from "@nestjs/authorization";
import { CanActivate, Type } from "@nestjs/common";
import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiUnauthorizedResponse } from "@nestjs/swagger";

interface AuthGuard {
  guards?: Type<CanActivate>[];
  unauthorizedResponse?: string;
}

/**
 * Applies the authorization guard after the global authentication guard and documents bearer auth.
 */
export function Auth(options_?: AuthGuard) {
  const options = {
    guards: [AuthorizationGuard],
    unauthorizedResponse: API_UNAUTHORISED_RESPONSE,
    ...options_,
  } satisfies AuthGuard;

  return applyDecorators(
    UseGuards(...options.guards),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: options.unauthorizedResponse }),
  );
}
