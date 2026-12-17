import { API_UNAUTHORISED_RESPONSE } from "@common/constant/index.js";
import { JwtAuthGuard } from "@common/guards/index.js";
import { AuthorizationGuard } from "@nestjs/authorization";
import { CanActivate, Type } from "@nestjs/common";
import { applyDecorators, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiUnauthorizedResponse } from "@nestjs/swagger";

interface AuthGuard {
  guards?: Type<CanActivate>[];
  unauthorizedResponse?: string;
}

/**
 * It's a decorator that uses the JwtAuthGuard and AuthorizationGuard guards, and returns an unauthorized
 * response if the user is not authenticated
 * @returns A function that returns a function
 */

export function Auth(options_?: AuthGuard) {
  const options = {
    guards: [JwtAuthGuard, AuthorizationGuard],
    unauthorizedResponse: API_UNAUTHORISED_RESPONSE,
    ...options_,
  } satisfies AuthGuard;

  return applyDecorators(
    UseGuards(...options.guards),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: options.unauthorizedResponse }),
  );
}
