export class AuthenticationResponse {
  /**
   * @example fb9eac5f-eb94-489b-8fca-24324558be18
   */
  user!: {
    idx?: string;
    id: number;
  };

  /**
   * @example eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXyJ9.eyJ
   */
  accessToken!: string;

  /**
   * Opaque single-use refresh token
   */
  refreshToken!: string;

  /** Access token lifetime in seconds */
  expiresIn!: number;
}
