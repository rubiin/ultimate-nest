import { AuthenticationResponse } from "@common/@types/index.js";
import {
  Auth,
  GenericController,
  LoggedInUser,
  Public,
  SwaggerResponse,
} from "@common/decorators/index.js";
import { User } from "@entities";
import { AuthService } from "@modules/auth/auth.service.js";
import { OidcService, type OidcRedirect, type TokenPair } from "@nestjs/authentication";
import { Can } from "@nestjs/authorization";
import { Body, Delete, Get, Param, Patch, Post, Query, Redirect } from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";

import {
  ChangePasswordDto,
  ForgotPasswordDto,
  RefreshTokenDto,
  ResetPasswordDto,
  UserLoginDto,
  VerifyEmailDto,
} from "./dtos/index.js";

@GenericController("auth", false)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly oidcService: OidcService,
  ) {}

  @Public()
  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: "User Login" })
  @ApiOkResponse({ type: AuthenticationResponse })
  login(@Body() loginDto: UserLoginDto): Promise<AuthenticationResponse> {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post("token/refresh")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Refresh token" })
  refresh(@Body() body: RefreshTokenDto): Promise<TokenPair> {
    return this.authService.refresh(body.refreshToken);
  }

  @Auth()
  @Auth()
  @Can.Anyone()
  @Post("logout")
  @ApiOperation({ summary: "Logout user" })
  async logout(@Body() body: RefreshTokenDto): Promise<void> {
    await this.authService.logout(body.refreshToken);
  }

  @Auth()
  @Auth()
  @Can.Anyone()
  @Delete("sessions")
  @ApiOperation({ summary: "Log out everywhere" })
  async revokeAllSessions(@LoggedInUser() user: User): Promise<void> {
    await this.authService.logoutAll(user);
  }

  @Public()
  @Patch("forgot-password")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @SwaggerResponse({ operation: "Forgot password" })
  forgotPassword(@Body() dto: ForgotPasswordDto): { message: string } {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Post("reset-password")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @SwaggerResponse({ operation: "Reset password" })
  resetUserPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    return this.authService.resetPassword(dto);
  }

  @Auth()
  @Auth()
  @Can.Anyone()
  @Post("change-password")
  @SwaggerResponse({ operation: "Change password" })
  changePassword(@Body() dto: ChangePasswordDto, @LoggedInUser() user: User): Promise<User> {
    return this.authService.changePassword(dto, user);
  }

  @Public()
  @Post("verify-email")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<{ message: string }> {
    return this.authService.verifyEmail(dto.token);
  }

  @Public()
  @Get(":provider")
  @Redirect()
  oauthLogin(
    @Param("provider") provider: string,
    @Query("redirectTo") redirectTo?: string,
    @Query("link") link?: string,
  ): Promise<OidcRedirect> {
    return this.oidcService.start(provider, { link: link === "true", redirectTo });
  }

  @Public()
  @Get(":provider/callback")
  @Redirect()
  oauthCallback(
    @Param("provider") provider: string,
    @Query() query: Record<string, unknown>,
  ): Promise<OidcRedirect> {
    return this.oidcService.finish(provider, query);
  }
}
