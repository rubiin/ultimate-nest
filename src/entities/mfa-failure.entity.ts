import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "mfa_failures" })
@Index({ name: "mfa_failures_user_id_failed_at_idx", properties: ["userId", "failedAt"] })
@Index({ name: "mfa_failures_failed_at_idx", properties: ["failedAt"] })
export class MfaFailureEntity {
  @PrimaryKey()
  id!: number;

  @Property({ columnType: "text" })
  userId!: string;

  @Property()
  failedAt!: Date;
}
