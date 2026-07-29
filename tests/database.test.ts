import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const clientInstance = { $queryRaw: vi.fn() };
  const PrismaPg = vi.fn(function PrismaPg() {});
  const PrismaClient = vi.fn(function PrismaClient() {
    return clientInstance;
  });

  return { clientInstance, PrismaClient, PrismaPg };
});

vi.mock("@prisma/adapter-pg", () => ({ PrismaPg: mocks.PrismaPg }));
vi.mock("@/generated/prisma/client", () => ({
  PrismaClient: mocks.PrismaClient,
}));

import { getDatabase } from "@/lib/database";

function clearDatabaseCache() {
  delete (globalThis as typeof globalThis & { mapperDatabase?: unknown })
    .mapperDatabase;
}

describe("getDatabase", () => {
  beforeEach(() => {
    clearDatabaseCache();
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://mapperjs:mapperjs@database:5432/mapperjs",
    );
    vi.stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    clearDatabaseCache();
    vi.unstubAllEnvs();
  });

  it("creates and caches a configured Prisma client outside production", () => {
    const firstClient = getDatabase();
    const secondClient = getDatabase();

    expect(firstClient).toBe(mocks.clientInstance);
    expect(secondClient).toBe(firstClient);
    expect(mocks.PrismaPg).toHaveBeenCalledOnce();
    expect(mocks.PrismaPg).toHaveBeenCalledWith({
      connectionString: "postgresql://mapperjs:mapperjs@database:5432/mapperjs",
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 20_000,
      max: 10,
    });
    expect(mocks.PrismaClient).toHaveBeenCalledWith({
      adapter: expect.any(mocks.PrismaPg),
    });
  });

  it("reuses a client already stored by hot reloading", () => {
    const existingClient = { $queryRaw: vi.fn() };
    (
      globalThis as typeof globalThis & {
        mapperDatabase?: typeof existingClient;
      }
    ).mapperDatabase = existingClient;

    expect(getDatabase()).toBe(existingClient);
    expect(mocks.PrismaPg).not.toHaveBeenCalled();
  });

  it("does not cache clients in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    getDatabase();
    getDatabase();

    expect(mocks.PrismaPg).toHaveBeenCalledTimes(2);
    expect(mocks.PrismaClient).toHaveBeenCalledTimes(2);
  });

  it("rejects a missing database URL", () => {
    vi.stubEnv("DATABASE_URL", "");

    expect(() => getDatabase()).toThrow("DATABASE_URL is not configured");
    expect(mocks.PrismaPg).not.toHaveBeenCalled();
  });
});
