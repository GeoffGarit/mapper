/// <reference types="jest" />

const mocks = (() => {
  const clientInstance = { $queryRaw: jest.fn() };
  const PrismaPg = jest.fn(function PrismaPg() {});
  const PrismaClient = jest.fn(function PrismaClient() {
    return clientInstance;
  });

  return { clientInstance, PrismaClient, PrismaPg };
})();

jest.mock("@prisma/adapter-pg", () => ({ PrismaPg: mockDeferred(() => mocks.PrismaPg) }));
jest.mock("@/generated/prisma/client", () => ({
  PrismaClient: mockDeferred(() => mocks.PrismaClient),
}));

import { getDatabase } from "@/lib/database";

function clearDatabaseCache() {
  delete (globalThis as typeof globalThis & { mapperDatabase?: unknown })
    .mapperDatabase;
}

describe("getDatabase", () => {
  beforeEach(() => {
    clearDatabaseCache();
    stubEnv(
      "DATABASE_URL",
      "postgresql://mapper:mapper@database:5432/mapper",
    );
    stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    clearDatabaseCache();
    restoreEnv();
  });

  it("creates and caches a configured Prisma client outside production", () => {
    const firstClient = getDatabase();
    const secondClient = getDatabase();

    expect(firstClient).toBe(mocks.clientInstance);
    expect(secondClient).toBe(firstClient);
    expect(mocks.PrismaPg).toHaveBeenCalledTimes(1);
    expect(mocks.PrismaPg).toHaveBeenCalledWith({
      connectionString: "postgresql://mapper:mapper@database:5432/mapper",
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 20_000,
      max: 10,
    });
    expect(mocks.PrismaClient).toHaveBeenCalledWith({
      adapter: expect.any(mocks.PrismaPg),
    });
  });

  it("reuses a client already stored by hot reloading", () => {
    const existingClient = { $queryRaw: jest.fn() };
    (
      globalThis as typeof globalThis & {
        mapperDatabase?: typeof existingClient;
      }
    ).mapperDatabase = existingClient;

    expect(getDatabase()).toBe(existingClient);
    expect(mocks.PrismaPg).not.toHaveBeenCalled();
  });

  it("does not cache clients in production", () => {
    stubEnv("NODE_ENV", "production");

    getDatabase();
    getDatabase();

    expect(mocks.PrismaPg).toHaveBeenCalledTimes(2);
    expect(mocks.PrismaClient).toHaveBeenCalledTimes(2);
  });

  it("rejects a missing database URL", () => {
    stubEnv("DATABASE_URL", "");

    expect(() => getDatabase()).toThrow("DATABASE_URL is not configured");
    expect(mocks.PrismaPg).not.toHaveBeenCalled();
  });
});
