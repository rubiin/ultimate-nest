import { Entity, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "mfa_authenticators" })
export class MfaAuthenticatorEntity {
  @PrimaryKey({ columnType: "text" })
  userId!: string;

  @Property({ columnType: "text" })
  secret!: string;

  @Property()
  confirmed!: boolean;

  @Property({ columnType: "text", nullable: true })
  pendingSecret?: string | null;

  @Property({ nullable: true })
  lastUsedStep?: number | null;
}
