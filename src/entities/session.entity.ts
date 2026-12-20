import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import type { MfaState } from "@nestjs/authentication";

@Entity({ tableName: "sessions" })
@Index({ name: "sessions_user_id_idx", properties: ["userId"] })
@Index({ name: "sessions_expires_at_idx", properties: ["expiresAt"] })
export class SessionEntity {
  @PrimaryKey({ columnType: "text" })
  id!: string;

  @Property({ columnType: "text" })
  userId!: string;

  @Property()
  createdAt!: Date;

  @Property()
  expiresAt!: Date;

  @Property()
  lastActiveAt!: Date;

  @Property({ columnType: "text", nullable: true })
  mfa?: MfaState | null;

  @Property({ type: "json", nullable: true })
  metadata?: Record<string, unknown> | null;
}
