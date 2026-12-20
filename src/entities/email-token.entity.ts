import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import type { EmailTokenPurpose } from "@nestjs/authentication";

@Entity({ tableName: "email_tokens" })
@Index({ name: "email_tokens_user_id_purpose_idx", properties: ["userId", "purpose"] })
@Index({ name: "email_tokens_expires_at_idx", properties: ["expiresAt"] })
export class EmailTokenEntity {
  @PrimaryKey({ columnType: "text" })
  id!: string;

  @Property({ columnType: "text" })
  purpose!: EmailTokenPurpose;

  @Property({ columnType: "text" })
  userId!: string;

  @Property({ columnType: "text" })
  email!: string;

  @Property({ columnType: "text", nullable: true })
  fingerprint?: string | null;

  @Property()
  createdAt!: Date;

  @Property()
  expiresAt!: Date;
}
