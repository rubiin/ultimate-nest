import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "oidc_logins" })
@Index({ name: "oidc_logins_expires_at_idx", properties: ["expiresAt"] })
export class OidcLoginEntity {
  @PrimaryKey({ columnType: "text" })
  state!: string;

  @Property({ columnType: "text" })
  provider!: string;

  @Property({ columnType: "text" })
  codeVerifier!: string;

  @Property({ columnType: "text", nullable: true })
  nonce?: string | null;

  @Property({ columnType: "text", nullable: true })
  redirectTo?: string | null;

  // Set for a link flow: the signed-in user and session that started it.
  @Property({ columnType: "text", nullable: true })
  linkUserId?: string | null;

  @Property({ columnType: "text", nullable: true })
  linkSessionId?: string | null;

  @Property()
  createdAt!: Date;

  @Property()
  expiresAt!: Date;
}
