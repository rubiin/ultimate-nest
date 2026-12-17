import type { ClientInfo } from "@common/@types/index.js";
import { AuthenticationResponse } from "@common/@types/index.js";
import { Auth, Client, GenericController, LoggedInUser } from "@common/decorators/index.js";
import { User } from "@entities";
import { translate } from "@lib/i18n/index.js";
import { AuthService } from "@modules/auth/auth.service.js";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  TWO_FACTOR_TOKEN_COOKIE,
  authCookieOptions,
} from "@modules/auth/strategies/cookie-token.extractor.js";
import { Can } from "@nestjs/authorization";
import { Body, Post, Res, UnauthorizedException, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Observable } from "rxjs";
import { switchMap, tap, throwError } from "rxjs";

import { TwofaDto } from "./dtos/twofa.dto.js";
import { TwoFactorService } from "./twofa.service.js";

@GenericController("2fa", false)
export class TwoFactorController {
  constructor(
    private readonly twoFactorAuthenticationService: TwoFactorService,
    private readonly authService: AuthService,
  ) {}

  // Setup routes take a full access token: a password-only (partial) token must not be able to
  // set up or replace the second factor.
  @Auth()
  @Can.Anyone()
  @Post("generate")
  @ApiOperation({ summary: "Generate a 2FA secret and return its QR code (PNG)" })
  @ApiConflictResponse({ description: "Two factor authentication is already enabled." })
  register(@Res() response: NestifyResponse, @LoggedInUser() user: User): Observable<unknown> {
    return this.twoFactorAuthenticationService.generateTwoFactorSecret(user).pipe(
      switchMap(({ otpAuthUrl }) => {
        return this.twoFactorAuthenticationService.pipeQrCodeStream(response, otpAuthUrl);
      }),
    );
  }

  @ApiBearerAuth()
  @Post("authenticate")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(AuthGuard("jwt2fa"))
  @ApiOperation({
    summary: "Exchange the partial token from login and a TOTP code for the full token pair",
  })
  @ApiOkResponse({ type: AuthenticationResponse })
  @ApiUnauthorizedResponse({
    description: "Missing or invalid partial (2fa) token, or invalid authentication code.",
  })
  authenticate(
    @LoggedInUser() user: User,
    @Body()
    twoFaAuthDto: TwofaDto,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) response: NestifyResponse,
  ): Observable<AuthenticationResponse> {
    return this.twoFactorAuthenticationService.isTwoFactorCodeValid(twoFaAuthDto.code, user).pipe(
      switchMap((isCodeValid) => {
        if (!isCodeValid)
          return throwError(
            () => new UnauthorizedException(translate("exception.invalidTwoFaCode")),
          );

        return this.authService.issueTokens(user, client);
      }),
      tap((tokens) => {
        const cookieOptions = authCookieOptions();

        response.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, cookieOptions);
        if (tokens.refreshToken)
          response.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions);
        response.clearCookie(TWO_FACTOR_TOKEN_COOKIE, { path: "/" });
      }),
    );
  }

  @Auth()
  @Can.Anyone()
  @Post("turn-on")
  turnOnTwoFactorAuthentication(
    @LoggedInUser() user: User,
    @Body()
    dto: TwofaDto,
  ): Observable<User> {
    return this.twoFactorAuthenticationService.turnOnTwoFactorAuthentication(dto.code, user);
  }
}
