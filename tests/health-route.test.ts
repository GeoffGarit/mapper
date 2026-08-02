import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getDatabase = vi.hoisted(() => vi.fn());

vi.mock("@/lib/database", () => ({ getDatabase }));

import { GET, dynamic, runtime } from "@/app/api/health/route";

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-10T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports the connected PostgreSQL database", async () => {
    const queryRaw = vi
      .fn()
      .mockResolvedValue([{ database: "mapper", postgresVersion: "18.4" }]);
    getDatabase.mockReturnValue({ $queryRaw: queryRaw });

    const response = await GET();

    expect(dynamic).toBe("force-dynamic");
    expect(runtime).toBe("nodejs");
    expect(queryRaw).toHaveBeenCalledOnce();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      database: { database: "mapper", postgresVersion: "18.4" },
      timestamp: "2026-07-10T12:00:00.000Z",
    });
  });

  it("returns a service error when PostgreSQL is unavailable", async () => {
    const error = new Error("connection refused");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    getDatabase.mockImplementation(() => {
      throw error;
    });

    const response = await GET();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      status: "error",
      message: "Database is unavailable",
      timestamp: "2026-07-10T12:00:00.000Z",
    });
    expect(consoleError).toHaveBeenCalledWith(
      "Database health check failed",
      error,
    );
  });
});
