import { IsStringField } from "@common/decorators/index.js";

export class RefreshTokenDto {
  /**
   * Refresh token of user
   */
  @IsStringField()
  refreshToken!: string;
}
