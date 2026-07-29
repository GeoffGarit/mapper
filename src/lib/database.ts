import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const globalForDatabase = globalThis as typeof globalThis & {
  mapperDatabase?: PrismaClient;
};

export function getDatabase(): PrismaClient {
  if (globalForDatabase.mapperDatabase) {
    return globalForDatabase.mapperDatabase;
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 20_000,
    max: 10,
  });
  const client = new PrismaClient({ adapter });

  if (process.env.NODE_ENV !== "production") {
    globalForDatabase.mapperDatabase = client;
  }

  return client;
}
