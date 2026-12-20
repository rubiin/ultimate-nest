import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "refresh_tokens" })
@Index({ name: "refresh_tokens_family_id_idx", properties: ["familyId"] })
@Index({ name: "refresh_tokens_user_id_idx", properties: ["userId"] })
@Index({ name: "refresh_tokens_family_expires_at_idx", properties: ["familyExpiresAt"] })
export class RefreshTokenEntity {
  @PrimaryKey({ columnType: "text" })
  id!: string;

  @Property({ columnType: "text" })
  familyId!: string;

  @Property({ columnType: "text" })
  userId!: string;

  @Property()
  createdAt!: Date;

  @Property()
  expiresAt!: Date;

  @Property()
  familyExpiresAt!: Date;

  @Property({ nullable: true })
  usedAt?: Date | null;

  // A family is revoked when any of its tokens is, covering successors saved after the revocation.
  @Property({ default: false })
  revoked = false;

  @Property({ type: "json", nullable: true })
  claims?: Record<string, unknown> | null;
}
