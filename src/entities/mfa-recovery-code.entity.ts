import { Entity, PrimaryKey } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "mfa_recovery_codes" })
export class MfaRecoveryCodeEntity {
  @PrimaryKey({ columnType: "text" })
  userId!: string;

  @PrimaryKey({ columnType: "text" })
  codeHash!: string;
}
