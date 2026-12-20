import { EntityManager, type PostgreSqlDriver } from "@mikro-orm/postgresql";
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
  type MagicLinkRecord,
  type MagicLinkStore,
  type MfaState,
  type MfaStore,
  type OidcStateStore,
  type OidcTransaction,
  type RefreshTokenRecord,
  type RefreshTokenStore,
  type SessionRecord,
  type SessionStore,
  type TotpRecord,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";

type DbDate = Date | string;

type SessionRow = {
  id: string;
  userId: string;
  createdAt: DbDate;
  expiresAt: DbDate;
  lastActiveAt: DbDate;
  mfa?: MfaState | null;
  metadata?: Record<string, unknown> | null;
};

type RefreshTokenRow = {
  id: string;
  familyId: string;
  userId: string;
  createdAt: DbDate;
  expiresAt: DbDate;
  familyExpiresAt: DbDate;
  usedAt?: DbDate | null;
  claims?: Record<string, unknown> | null;
};

type TotpRow = {
  secret: string;
  confirmed: boolean;
  pendingSecret?: string | null;
  lastUsedStep?: number | null;
};

type MagicLinkRow = {
  id: string;
  email: string;
  createdAt: DbDate;
  expiresAt: DbDate;
  redirectTo?: string | null;
};

type OidcLoginRow = {
  state: string;
  provider: string;
  codeVerifier: string;
  nonce?: string | null;
  redirectTo?: string | null;
  linkUserId?: string | null;
  linkSessionId?: string | null;
  createdAt: DbDate;
  expiresAt: DbDate;
};

type EmailTokenRow = {
  id: string;
  purpose: EmailTokenPurpose;
  userId: string;
  email: string;
  fingerprint?: string | null;
  createdAt: DbDate;
  expiresAt: DbDate;
};

const SESSION_COLUMNS = `id, user_id as "userId", created_at as "createdAt", expires_at as "expiresAt",
  last_active_at as "lastActiveAt", mfa, metadata`;

/**
 * Keeps sessions, refresh tokens, authenticators and pending links in PostgreSQL through
 * MikroORM. Every method that decides whether something works once is a single conditional
 * statement, so the guarantees hold with any number of API instances.
 */
@Injectable()
export class MikroOrmAuthenticationStore
  implements
    SessionStore,
    RefreshTokenStore,
    MfaStore,
    MagicLinkStore,
    OidcStateStore,
    EmailTokenStore
{
  /** Pending links and logins kept per table: anyone can create them. */
  protected readonly maxPending = 100_000;

  constructor(
    private readonly em: EntityManager<PostgreSqlDriver>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({
      sessions: this,
      refreshTokens: this,
      mfa: this,
      magicLinks: this,
      oidcStates: this,
      emailTokens: this,
    });
  }

  // Sessions

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.exec<SessionRow>(
      `select ${SESSION_COLUMNS} from sessions where id = ?`,
      [id],
    );

    return row ? toSessionRecord(row) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.exec(
      `insert into sessions (id, user_id, created_at, expires_at, last_active_at, mfa, metadata)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.userId,
        record.createdAt,
        record.expiresAt,
        record.lastActiveAt,
        record.mfa ?? null,
        record.metadata ?? null,
      ],
    );
    await this.exec(`delete from sessions where expires_at <= ?`, [record.createdAt]);
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    // Conditional: a session deleted by a sign-out stays deleted.
    await this.exec(`update sessions set last_active_at = ? where id = ? and last_active_at < ?`, [
      lastActiveAt,
      id,
      lastActiveAt,
    ]);
  }

  async deleteSession(id: string): Promise<boolean> {
    const rows = await this.exec<{ id: string }>(`delete from sessions where id = ? returning id`, [
      id,
    ]);

    return rows.length > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.exec<SessionRow>(
      `select ${SESSION_COLUMNS} from sessions where user_id = ?`,
      [userId],
    );

    return rows.map(toSessionRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.exec(`delete from sessions where user_id = ?`, [userId]);
  }

  // Refresh tokens

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.exec<RefreshTokenRow>(
      `select id, family_id as "familyId", user_id as "userId", created_at as "createdAt",
         expires_at as "expiresAt", family_expires_at as "familyExpiresAt",
         used_at as "usedAt", claims
       from refresh_tokens where id = ?`,
      [id],
    );

    return row ? toRefreshTokenRecord(row) : undefined;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.exec(
      `insert into refresh_tokens (id, family_id, user_id, created_at, expires_at,
         family_expires_at, used_at, revoked, claims)
       values (?, ?, ?, ?, ?, ?, ?, false, ?)`,
      [
        record.id,
        record.familyId,
        record.userId,
        record.createdAt,
        record.expiresAt,
        record.familyExpiresAt,
        record.usedAt ?? null,
        record.claims ?? null,
      ],
    );
    // Locked in id order, like the revocations: otherwise revoking an expired family, which
    // this deletes, can deadlock with it.
    await this.exec(
      `delete from refresh_tokens where id in (
         select id from refresh_tokens where family_expires_at <= ? order by id for update
       )`,
      [record.createdAt],
    );
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // Conditional: of two refreshes with the same token, one updates the row.
    const rows = await this.exec<{ id: string }>(
      `update refresh_tokens set used_at = ? where id = ? and used_at is null returning id`,
      [at, id],
    );

    return rows.length === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.exec(
      `update refresh_tokens set revoked = true where id in (
         select id from refresh_tokens where family_id = ? order by id for update
       )`,
      [familyId],
    );
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const rows = await this.exec<{ id: string }>(
      `select id from refresh_tokens where family_id = ? and revoked = true limit 1`,
      [familyId],
    );

    return rows.length > 0;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.exec(
      `update refresh_tokens set revoked = true where id in (
         select id from refresh_tokens where user_id = ? order by id for update
       )`,
      [userId],
    );
  }

  // Authenticators, recovery codes and failed attempts

  async getTotp(userId: string): Promise<TotpRecord | undefined> {
    const [row] = await this.exec<TotpRow>(
      `select secret, confirmed, pending_secret as "pendingSecret",
         last_used_step as "lastUsedStep"
       from mfa_authenticators where user_id = ?`,
      [userId],
    );

    return row ? (withoutNulls(row) as TotpRecord) : undefined;
  }

  async saveTotp(userId: string, record: TotpRecord | null): Promise<void> {
    if (!record) {
      await this.exec(`delete from mfa_authenticators where user_id = ?`, [userId]);
      return;
    }

    // Never lower the claimed step: the record may have been read before a claim.
    await this.exec(
      `insert into mfa_authenticators (user_id, secret, confirmed, pending_secret, last_used_step)
       values (?, ?, ?, ?, ?)
       on conflict (user_id) do update set
         secret = excluded.secret,
         confirmed = excluded.confirmed,
         pending_secret = excluded.pending_secret,
         last_used_step = greatest(mfa_authenticators.last_used_step, excluded.last_used_step)`,
      [
        userId,
        record.secret,
        record.confirmed,
        record.pendingSecret ?? null,
        record.lastUsedStep ?? null,
      ],
    );
  }

  async claimTotpStep(userId: string, step: number): Promise<boolean> {
    // Conditional: a code's time step is accepted once.
    const rows = await this.exec<{ userId: string }>(
      `update mfa_authenticators set last_used_step = ?
       where user_id = ? and (last_used_step is null or last_used_step < ?)
       returning user_id as "userId"`,
      [step, userId, step],
    );

    return rows.length === 1;
  }

  async saveRecoveryCodes(userId: string, hashes: string[]): Promise<void> {
    await this.em.transactional(async (tx) => {
      await this.execIn(tx, `delete from mfa_recovery_codes where user_id = ?`, [userId]);
      for (const hash of new Set(hashes)) {
        await this.execIn(tx, `insert into mfa_recovery_codes (user_id, code_hash) values (?, ?)`, [
          userId,
          hash,
        ]);
      }
    });
  }

  async consumeRecoveryCode(userId: string, hash: string): Promise<boolean> {
    const rows = await this.exec<{ userId: string }>(
      `delete from mfa_recovery_codes where user_id = ? and code_hash = ?
       returning user_id as "userId"`,
      [userId, hash],
    );

    return rows.length === 1;
  }

  async countRecoveryCodes(userId: string): Promise<number> {
    const [row] = await this.exec<{ count: number }>(
      `select count(*)::int as count from mfa_recovery_codes where user_id = ?`,
      [userId],
    );

    return row?.count ?? 0;
  }

  async recordMfaFailure(userId: string, windowMs: number, now: number): Promise<number> {
    // Insert, then count, each committed on its own (no transaction): every attempt
    // counts itself and all those recorded before it.
    await this.exec(`insert into mfa_failures (user_id, failed_at) values (?, ?)`, [
      userId,
      new Date(now),
    ]);
    const failures = await this.countMfaFailures(userId, windowMs, now);
    await this.exec(`delete from mfa_failures where failed_at <= ?`, [new Date(now - windowMs)]);

    return failures;
  }

  async countMfaFailures(userId: string, windowMs: number, now: number): Promise<number> {
    const [row] = await this.exec<{ count: number }>(
      `select count(*)::int as count from mfa_failures
       where user_id = ? and failed_at > ?`,
      [userId, new Date(now - windowMs)],
    );

    return row?.count ?? 0;
  }

  async clearMfaFailures(userId: string): Promise<void> {
    await this.exec(`delete from mfa_failures where user_id = ?`, [userId]);
  }

  // Magic links

  async saveMagicLink(record: MagicLinkRecord): Promise<void> {
    await this.exec(
      `insert into magic_links (id, email, created_at, expires_at, redirect_to)
       values (?, ?, ?, ?, ?)`,
      [record.id, record.email, record.createdAt, record.expiresAt, record.redirectTo ?? null],
    );
    await this.trim("magic_links", record.createdAt);
  }

  async consumeMagicLink(id: string): Promise<MagicLinkRecord | undefined> {
    const [row] = await this.exec<MagicLinkRow>(
      `delete from magic_links where id = ?
       returning id, email, created_at as "createdAt", expires_at as "expiresAt",
         redirect_to as "redirectTo"`,
      [id],
    );

    return row ? toMagicLinkRecord(row) : undefined;
  }

  // Sign-ins with a provider in progress

  async saveOidcState({ link, ...login }: OidcTransaction): Promise<void> {
    await this.exec(
      `insert into oidc_logins (state, provider, code_verifier, nonce, redirect_to,
         link_user_id, link_session_id, created_at, expires_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        login.state,
        login.provider,
        login.codeVerifier,
        login.nonce ?? null,
        login.redirectTo ?? null,
        link?.userId ?? null,
        link?.sessionId ?? null,
        login.createdAt,
        login.expiresAt,
      ],
    );
    await this.trim("oidc_logins", login.createdAt);
  }

  async consumeOidcState(state: string): Promise<OidcTransaction | undefined> {
    const [row] = await this.exec<OidcLoginRow>(
      `delete from oidc_logins where state = ?
       returning state, provider, code_verifier as "codeVerifier", nonce,
         redirect_to as "redirectTo", link_user_id as "linkUserId",
         link_session_id as "linkSessionId", created_at as "createdAt",
         expires_at as "expiresAt"`,
      [state],
    );
    if (!row) return undefined;

    const { linkUserId, linkSessionId, createdAt, expiresAt, ...rest } = row;
    const login = withoutNulls({
      ...rest,
      createdAt: toDate(createdAt),
      expiresAt: toDate(expiresAt),
    });

    return (
      linkUserId && linkSessionId
        ? { ...login, link: { userId: linkUserId, sessionId: linkSessionId } }
        : login
    ) as OidcTransaction;
  }

  // Password reset and email verification links

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.exec(
      `insert into email_tokens (id, purpose, user_id, email, fingerprint, created_at, expires_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.purpose,
        record.userId,
        record.email,
        record.fingerprint ?? null,
        record.createdAt,
        record.expiresAt,
      ],
    );
    await this.trim("email_tokens", record.createdAt);
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const [row] = await this.exec<EmailTokenRow>(
      `delete from email_tokens where id = ? and purpose = ?
       returning id, purpose, user_id as "userId", email, fingerprint,
         created_at as "createdAt", expires_at as "expiresAt"`,
      [id, purpose],
    );

    return row ? toEmailTokenRecord(row) : undefined;
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.exec(`delete from email_tokens where user_id = ? and purpose = ?`, [
      userId,
      purpose,
    ]);
  }

  /** Deletes what expired, and past `maxPending`, what expires first. */
  private async trim(
    table: "magic_links" | "oidc_logins" | "email_tokens",
    now: Date,
  ): Promise<void> {
    await this.exec(`delete from ${table} where expires_at <= ?`, [now]);
    const [cutoff] = await this.exec<{ expiresAt: DbDate }>(
      `select expires_at as "expiresAt" from ${table}
       order by expires_at desc limit 1 offset ?`,
      [this.maxPending],
    );
    if (cutoff) {
      await this.exec(`delete from ${table} where expires_at <= ?`, [toDate(cutoff.expiresAt)]);
    }
  }

  private exec<Row>(query: string, params: readonly unknown[] = []): Promise<Row[]> {
    return this.execIn(this.em, query, params);
  }

  private async execIn<Row>(
    em: EntityManager<PostgreSqlDriver>,
    query: string,
    params: readonly unknown[] = [],
  ): Promise<Row[]> {
    const rows = await em
      .getConnection()
      .execute<Record<string, unknown>[]>(query, params, "all", em.getTransactionContext());

    return rows as unknown as Row[];
  }
}

/** A row without its NULL columns: the package's records leave optional fields out. */
type WithoutNulls<T> = { [K in keyof T as null extends T[K] ? never : K]: T[K] } & {
  [K in keyof T as null extends T[K] ? K : never]?: Exclude<T[K], null>;
};

function withoutNulls<T extends object>(row: T): WithoutNulls<T> {
  return Object.fromEntries(
    Object.entries(row).filter(([, value]) => value !== null),
  ) as WithoutNulls<T>;
}

/** MikroORM's PostgreSQL connection returns timestamps as raw strings. */
function toDate(value: DbDate): Date {
  return value instanceof Date ? value : new Date(value);
}

function toSessionRecord(row: SessionRow): SessionRecord {
  const { createdAt, expiresAt, lastActiveAt, ...rest } = row;

  return withoutNulls({
    ...rest,
    createdAt: toDate(createdAt),
    expiresAt: toDate(expiresAt),
    lastActiveAt: toDate(lastActiveAt),
  }) as SessionRecord;
}

function toRefreshTokenRecord(row: RefreshTokenRow): RefreshTokenRecord {
  const { createdAt, expiresAt, familyExpiresAt, usedAt, ...rest } = row;

  return withoutNulls({
    ...rest,
    createdAt: toDate(createdAt),
    expiresAt: toDate(expiresAt),
    familyExpiresAt: toDate(familyExpiresAt),
    usedAt: usedAt == null ? null : toDate(usedAt),
  }) as RefreshTokenRecord;
}

function toMagicLinkRecord(row: MagicLinkRow): MagicLinkRecord {
  const { createdAt, expiresAt, ...rest } = row;

  return withoutNulls({
    ...rest,
    createdAt: toDate(createdAt),
    expiresAt: toDate(expiresAt),
  }) as MagicLinkRecord;
}

function toEmailTokenRecord(row: EmailTokenRow): EmailTokenRecord {
  const { createdAt, expiresAt, ...rest } = row;

  return withoutNulls({
    ...rest,
    createdAt: toDate(createdAt),
    expiresAt: toDate(expiresAt),
  }) as EmailTokenRecord;
}
