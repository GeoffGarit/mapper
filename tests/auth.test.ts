import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const cookieStore = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };
  const database = {
    user: { findFirst: vi.fn(), create: vi.fn() },
    session: { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() },
  };
  return {
    cookieStore,
    cookies: vi.fn(async () => cookieStore),
    database,
    getDatabase: vi.fn(() => database),
    redirect: vi.fn(),
  };
});

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/database", () => ({ getDatabase: mocks.getDatabase }));

import {
  authenticateUser,
  createSession,
  deleteSession,
  getCurrentUser,
  hashPassword,
  registerUser,
  requireAdmin,
  requireUser,
  verifyPassword,
} from "@/lib/auth";

const user = {
  id: "user-1",
  email: "alice@example.com",
  username: "alice",
  admin: false,
  theme: "SYSTEM",
};

describe("authentication services", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-10T12:00:00.000Z"));
    vi.stubEnv("NODE_ENV", "test");
    mocks.cookieStore.get.mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("hashes and verifies passwords safely", async () => {
    const encoded = await hashPassword("a-secure-password");

    expect(encoded).toMatch(/^[a-f\d]{32}:[a-f\d]{128}$/);
    await expect(verifyPassword("a-secure-password", encoded)).resolves.toBe(
      true,
    );
    await expect(verifyPassword("wrong-password", encoded)).resolves.toBe(
      false,
    );
    await expect(verifyPassword("password", "invalid")).resolves.toBe(false);
  });

  it("registers a normalized new user", async () => {
    mocks.database.user.findFirst.mockResolvedValue(null);
    mocks.database.user.create.mockImplementation(async ({ data }) => ({
      ...user,
      ...data,
    }));

    const result = await registerUser({
      email: "  ALICE@example.com ",
      username: " Alice_Map ",
      password: "a-secure-password",
    });

    expect(result?.email).toBe("alice@example.com");
    expect(mocks.database.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "alice@example.com",
          username: "alice_map",
        }),
      }),
    );
  });

  it("refuses an existing registration", async () => {
    mocks.database.user.findFirst.mockResolvedValue(user);
    await expect(
      registerUser({
        email: user.email,
        username: user.username,
        password: "password",
      }),
    ).resolves.toBeNull();
  });

  it("authenticates valid credentials and rejects invalid ones", async () => {
    const passwordHash = await hashPassword("a-secure-password");
    mocks.database.user.findFirst.mockResolvedValue({ ...user, passwordHash });

    await expect(
      authenticateUser(user.email, "a-secure-password"),
    ).resolves.toEqual(user);
    await expect(
      authenticateUser(user.email, "wrong-password"),
    ).resolves.toBeNull();
    mocks.database.user.findFirst.mockResolvedValue(null);
    await expect(
      authenticateUser(user.email, "a-secure-password"),
    ).resolves.toBeNull();
  });

  it("creates secure development and production sessions", async () => {
    await createSession(user.id);
    expect(mocks.database.session.create).toHaveBeenCalled();
    expect(mocks.cookieStore.set).toHaveBeenLastCalledWith(
      "mapper_session",
      expect.stringMatching(/^[a-f\d]{64}$/),
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        secure: false,
      }),
    );

    vi.stubEnv("NODE_ENV", "production");
    await createSession(user.id);
    expect(mocks.cookieStore.set).toHaveBeenLastCalledWith(
      "mapper_session",
      expect.any(String),
      expect.objectContaining({ secure: true }),
    );
  });

  it("reads only active sessions", async () => {
    await expect(getCurrentUser()).resolves.toBeNull();

    mocks.cookieStore.get.mockReturnValue({ value: "token" });
    mocks.database.session.findUnique.mockResolvedValue(null);
    await expect(getCurrentUser()).resolves.toBeNull();

    mocks.database.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-07-10T11:59:00.000Z"),
      user,
    });
    await expect(getCurrentUser()).resolves.toBeNull();

    mocks.database.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-07-11T12:00:00.000Z"),
      user,
    });
    await expect(getCurrentUser()).resolves.toEqual(user);
    expect(mocks.database.session.findUnique).toHaveBeenLastCalledWith({
      where: { tokenHash: expect.stringMatching(/^[a-f\d]{64}$/) },
      select: {
        expiresAt: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            admin: true,
            theme: true,
          },
        },
      },
    });
  });

  it("deletes sessions with and without an existing cookie", async () => {
    await deleteSession();
    expect(mocks.database.session.deleteMany).not.toHaveBeenCalled();
    expect(mocks.cookieStore.delete).toHaveBeenCalledWith("mapper_session");

    mocks.cookieStore.get.mockReturnValue({ value: "token" });
    await deleteSession();
    expect(mocks.database.session.deleteMany).toHaveBeenCalled();
  });

  it("requires an authenticated user", async () => {
    mocks.cookieStore.get.mockReturnValue({ value: "token" });
    mocks.database.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-07-11T12:00:00.000Z"),
      user,
    });
    await expect(requireUser()).resolves.toEqual(user);

    mocks.cookieStore.get.mockReturnValue(undefined);
    await requireUser();
    expect(mocks.redirect).toHaveBeenCalledWith("/");
  });

  it("requires the admin flag for administration", async () => {
    mocks.cookieStore.get.mockReturnValue({ value: "token" });
    mocks.database.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-07-11T12:00:00.000Z"),
      user: { ...user, admin: true },
    });
    await expect(requireAdmin()).resolves.toEqual({ ...user, admin: true });
    mocks.database.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-07-11T12:00:00.000Z"),
      user,
    });
    await requireAdmin();
    expect(mocks.redirect).toHaveBeenCalledWith("/workspace");
  });
});
