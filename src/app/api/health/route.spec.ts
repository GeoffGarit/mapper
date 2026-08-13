/// <reference types="jest" />

const mockGetDatabase = jest.fn();

jest.mock("@/lib/database", () => ({ getDatabase: mockDeferred(() => mockGetDatabase) }));

import { GET, dynamic, runtime } from "@/app/api/health/route";

describe("GET /api/health", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-10T12:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("reports the connected PostgreSQL database", async () => {
    const queryRaw = jest
      .fn()
      .mockResolvedValue([{ database: "mapper", postgresVersion: "18.4" }]);
    mockGetDatabase.mockReturnValue({ $queryRaw: queryRaw });

    const response = await GET();

    expect(dynamic).toBe("force-dynamic");
    expect(runtime).toBe("nodejs");
    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      database: { database: "mapper", postgresVersion: "18.4" },
      timestamp: "2026-07-10T12:00:00.000Z",
    });
  });

  it("returns a service error when PostgreSQL is unavailable", async () => {
    const error = new Error("connection refused");
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockGetDatabase.mockImplementation(() => {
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
