import { MikroORM } from "@mikro-orm/postgresql";
import { TsMorphMetadataProvider } from "@mikro-orm/reflection";
import { AuthenticationStorage } from "@nestjs/authentication";
import { authenticationStoreContract } from "@nestjs/authentication/testing";

import * as entities from "../../src/entities/index.js";
import { MikroOrmAuthenticationStore } from "../../src/modules/auth/mikro-orm-authentication.store.js";

const TEST_DB = "ultimate_nest_auth_store_test";

const connection = {
  host: process.env.DB_HOST ?? "localhost",
  password: process.env.DB_PASSWORD ?? "nestify",
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME ?? "nestify",
};

const entityList = Object.values(entities).filter((e) => typeof e === "function") as never[];

class CappedStore extends MikroOrmAuthenticationStore {
  protected override readonly maxPending = 3;
}

describe("MikroOrmAuthenticationStore", () => {
  let adminOrm: MikroORM;
  let orm: MikroORM;

  beforeAll(async () => {
    adminOrm = await MikroORM.init({
      ...connection,
      dbName: "postgres",
      entities: entityList,
      connect: true,
      metadataProvider: TsMorphMetadataProvider,
    });

    const [existing] = await adminOrm.em
      .getConnection()
      .execute<{ exists: boolean }[]>(
        `select exists(select 1 from pg_database where datname = ?) as exists`,
        [TEST_DB],
      );

    if (!existing?.exists) {
      await adminOrm.em.getConnection().execute(`create database ${TEST_DB}`);
    }

    orm = await MikroORM.init({
      ...connection,
      dbName: TEST_DB,
      entities: entityList,
      metadataProvider: TsMorphMetadataProvider,
      schemaGenerator: { disableForeignKeys: false },
    });
    await orm.schema.refresh();
  }, 60_000);

  afterAll(async () => {
    await orm?.close();
    if (adminOrm) {
      await adminOrm.em.getConnection().execute(`drop database if exists ${TEST_DB} with (force)`);
      await adminOrm.close();
    }
  });

  async function emptyStore() {
    await orm.em.getConnection().execute(
      `truncate sessions, refresh_tokens, mfa_authenticators, mfa_recovery_codes,
           mfa_failures, magic_links, oidc_logins, email_tokens restart identity cascade`,
    );
    const store = new CappedStore(orm.em.fork(), new AuthenticationStorage());

    return {
      sessions: store,
      refreshTokens: store,
      mfa: store,
      magicLinks: store,
      oidcStates: store,
      emailTokens: store,
    };
  }

  for (const testCase of authenticationStoreContract(emptyStore, {
    concurrent: true,
    maxPending: 3,
  })) {
    it(testCase.name, testCase.run);
  }
});
