import { createMock } from "@golevelup/ts-vitest";
import { EntityManager, type PostgreSqlDriver } from "@mikro-orm/postgresql";
import { AuthenticationStorage } from "@nestjs/authentication";

import { MikroOrmAuthenticationStore } from "./mikro-orm-authentication.store.js";

describe("MikroOrmAuthenticationStore", () => {
  it("registers all six store contracts", () => {
    const storage = new AuthenticationStorage();
    const em = createMock<EntityManager<PostgreSqlDriver>>();

    const store = new MikroOrmAuthenticationStore(em, storage);

    expect(storage.sessions).toBe(store);
    expect(storage.refreshTokens).toBe(store);
    expect(storage.mfa).toBe(store);
    expect(storage.magicLinks).toBe(store);
    expect(storage.oidcStates).toBe(store);
    expect(storage.emailTokens).toBe(store);
  });
});
