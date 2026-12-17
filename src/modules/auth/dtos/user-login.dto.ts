import { IsEmailField, IsStringField } from "@common/decorators/index.js";
import { validationI18nMessage } from "@lib/i18n/index.js";
import { IsNotEmpty } from "class-validator";

export class UserLoginDto {
  /**
   * Email of user
   * @example someone@something.com
   */
  @IsEmailField()
  email!: string;

  /**
   * Password of user
   * @example AVeryGoodPassword@&67t75
   */
  @IsNotEmpty({ message: validationI18nMessage("validation.isNotEmpty") })
  password?: string;

  /**
   * TOTP code, required when two-factor authentication is enabled
   */
  @IsStringField({ required: false })
  code?: string;

  /**
   * Recovery code, usable instead of the TOTP code
   */
  @IsStringField({ required: false })
  recoveryCode?: string;
}
