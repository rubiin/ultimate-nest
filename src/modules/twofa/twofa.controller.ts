import { Auth, GenericController, LoggedInUser } from "@common/decorators/index.js";
import { User } from "@entities";
import { translate } from "@lib/i18n/index.js";
import { Authenticate, MfaService, SignInService } from "@nestjs/authentication";
import { Can } from "@nestjs/authorization";
import { Body, Delete, Post, UnauthorizedException } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";

import { TwofaDto } from "./dtos/twofa.dto.js";

@GenericController("2fa")
@Auth()
export class TwoFactorController {
  constructor(
    private readonly mfaService: MfaService,
    private readonly signInService: SignInService,
  ) {}

  @Can.Anyone()
  @Post("enroll")
  @ApiOperation({ summary: "Start TOTP enrollment and return its secret and otpauth URI" })
  enroll(@LoggedInUser() user: User) {
    return this.mfaService.enroll(String(user.id), user.email);
  }

  @Can.Anyone()
  @Post("confirm")
  @ApiOperation({ summary: "Confirm a pending TOTP enrollment" })
  async confirm(@LoggedInUser() user: User, @Body() dto: TwofaDto) {
    const confirmed = await this.signInService.confirmMfa(String(user.id), dto.code);

    if (!confirmed) throw new UnauthorizedException(translate("exception.invalidTwoFaCode"));

    return { confirmed: true };
  }

  @Can.Anyone()
  @Authenticate({ mfa: true })
  @Post("recovery-codes")
  @ApiOperation({ summary: "Generate a fresh batch of recovery codes" })
  async recoveryCodes(@LoggedInUser() user: User) {
    return { codes: await this.mfaService.generateRecoveryCodes(String(user.id)) };
  }

  @Can.Anyone()
  @Authenticate({ mfa: true })
  @Delete()
  @ApiOperation({ summary: "Disable two-factor authentication" })
  async disable(@LoggedInUser() user: User) {
    await this.mfaService.disable(String(user.id));

    return { message: translate("exception.twoFaDisabled") };
  }
}
