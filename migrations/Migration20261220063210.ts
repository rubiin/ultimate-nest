import { Migration } from '@mikro-orm/migrations';

export class Migration20261220063210 extends Migration {

  override name = 'Migration20261220063210';

  override up(): void | Promise<void> {
    this.addSql(`create table "email_tokens" ("id" text not null, "purpose" text not null, "user_id" text not null, "email" text not null, "fingerprint" text null, "created_at" timestamptz not null, "expires_at" timestamptz not null, primary key ("id"));`);
    this.addSql(`create index "email_tokens_expires_at_idx" on "email_tokens" ("expires_at");`);
    this.addSql(`create index "email_tokens_user_id_purpose_idx" on "email_tokens" ("user_id", "purpose");`);

    this.addSql(`create table "magic_links" ("id" text not null, "email" text not null, "created_at" timestamptz not null, "expires_at" timestamptz not null, "redirect_to" text null, primary key ("id"));`);
    this.addSql(`create index "magic_links_expires_at_idx" on "magic_links" ("expires_at");`);

    this.addSql(`create table "mfa_authenticators" ("user_id" text not null, "secret" text not null, "confirmed" boolean not null, "pending_secret" text null, "last_used_step" int null, primary key ("user_id"));`);

    this.addSql(`create table "mfa_failures" ("id" serial primary key, "user_id" text not null, "failed_at" timestamptz not null);`);
    this.addSql(`create index "mfa_failures_failed_at_idx" on "mfa_failures" ("failed_at");`);
    this.addSql(`create index "mfa_failures_user_id_failed_at_idx" on "mfa_failures" ("user_id", "failed_at");`);

    this.addSql(`create table "mfa_recovery_codes" ("user_id" text not null, "code_hash" text not null, primary key ("user_id", "code_hash"));`);

    this.addSql(`create table "oidc_logins" ("state" text not null, "provider" text not null, "code_verifier" text not null, "nonce" text null, "redirect_to" text null, "link_user_id" text null, "link_session_id" text null, "created_at" timestamptz not null, "expires_at" timestamptz not null, primary key ("state"));`);
    this.addSql(`create index "oidc_logins_expires_at_idx" on "oidc_logins" ("expires_at");`);

    this.addSql(`create table "refresh_tokens" ("id" text not null, "family_id" text not null, "user_id" text not null, "created_at" timestamptz not null, "expires_at" timestamptz not null, "family_expires_at" timestamptz not null, "used_at" timestamptz null, "revoked" boolean not null default false, "claims" jsonb null, primary key ("id"));`);
    this.addSql(`create index "refresh_tokens_family_expires_at_idx" on "refresh_tokens" ("family_expires_at");`);
    this.addSql(`create index "refresh_tokens_user_id_idx" on "refresh_tokens" ("user_id");`);
    this.addSql(`create index "refresh_tokens_family_id_idx" on "refresh_tokens" ("family_id");`);

    this.addSql(`create table "sessions" ("id" text not null, "user_id" text not null, "created_at" timestamptz not null, "expires_at" timestamptz not null, "last_active_at" timestamptz not null, "mfa" text null, "metadata" jsonb null, primary key ("id"));`);
    this.addSql(`create index "sessions_expires_at_idx" on "sessions" ("expires_at");`);
    this.addSql(`create index "sessions_user_id_idx" on "sessions" ("user_id");`);
  }

  override down(): void | Promise<void> {
    this.addSql(`drop table if exists "email_tokens" cascade;`);
    this.addSql(`drop table if exists "magic_links" cascade;`);
    this.addSql(`drop table if exists "mfa_authenticators" cascade;`);
    this.addSql(`drop table if exists "mfa_failures" cascade;`);
    this.addSql(`drop table if exists "mfa_recovery_codes" cascade;`);
    this.addSql(`drop table if exists "oidc_logins" cascade;`);
    this.addSql(`drop table if exists "refresh_tokens" cascade;`);
    this.addSql(`drop table if exists "sessions" cascade;`);

  }

}
