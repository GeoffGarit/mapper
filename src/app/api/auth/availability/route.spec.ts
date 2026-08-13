/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  findUnique: jest.fn(),
});

jest.mock("@/lib/database", () => ({
  getDatabase: () => ({ user: { findUnique: mockDeferred(() => mocks.findUnique) } }),
}));

import { dynamic, GET, runtime } from "@/app/api/auth/availability/route";

describe("GET /api/auth/availability", () => {
  beforeEach(() => {
    mocks.findUnique.mockResolvedValue(null);
  });

  it("requires at least one identifier", async () => {
    const response = await GET(new Request("http://localhost/api/auth/availability"));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Missing email or username" });
  });

  it("checks and normalizes both unique values", async () => {
    mocks.findUnique.mockResolvedValueOnce({ id: "email-owner" }).mockResolvedValueOnce(null);
    const response = await GET(new Request("http://localhost/api/auth/availability?email=%20Alice%40Example.com%20&username=%20New_User%20"));
    expect(dynamic).toBe("force-dynamic");
    expect(runtime).toBe("nodejs");
    await expect(response.json()).resolves.toEqual({ emailAvailable: false, usernameAvailable: true });
    expect(mocks.findUnique).toHaveBeenNthCalledWith(1, { where: { email: "alice@example.com" }, select: { id: true } });
    expect(mocks.findUnique).toHaveBeenNthCalledWith(2, { where: { username: "new_user" }, select: { id: true } });
  });

  it("checks only an email", async () => {
    const response = await GET(new Request("http://localhost/api/auth/availability?email=new%40example.com"));
    await expect(response.json()).resolves.toEqual({ emailAvailable: true, usernameAvailable: null });
  });

  it("checks only a username", async () => {
    mocks.findUnique.mockResolvedValue({ id: "user-1" });
    const response = await GET(new Request("http://localhost/api/auth/availability?username=alice"));
    await expect(response.json()).resolves.toEqual({ emailAvailable: null, usernameAvailable: false });
  });

  it("reports database failures", async () => {
    mocks.findUnique.mockRejectedValue(new Error("database"));
    const response = await GET(new Request("http://localhost/api/auth/availability?username=alice"));
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: "Availability check unavailable" });
  });
});
