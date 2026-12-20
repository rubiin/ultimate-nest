import { Entity, Index, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";

@Entity({ tableName: "magic_links" })
@Index({ name: "magic_links_expires_at_idx", properties: ["expiresAt"] })
export class MagicLinkEntity {
  @PrimaryKey({ columnType: "text" })
  id!: string;

  @Property({ columnType: "text" })
  email!: string;

  @Property()
  createdAt!: Date;

  @Property()
  expiresAt!: Date;

  @Property({ columnType: "text", nullable: true })
  redirectTo?: string | null;
}
