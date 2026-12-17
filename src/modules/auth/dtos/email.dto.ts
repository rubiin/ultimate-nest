import { IsEmailField, IsStringField } from "@common/decorators/index.js";

export class ForgotPasswordDto {
  /**
   * Email of user
   * @example someone@something.com
   */
  @IsEmailField()
  email!: string;
}

export class VerifyEmailDto {
  /**
   * Token sent on email
   */
  @IsStringField()
  token!: string;
}
