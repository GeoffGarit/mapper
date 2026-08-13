/// <reference types="jest" />

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  authenticateUser: jest.fn(),
  createSession: jest.fn(),
  deleteSession: jest.fn(),
  redirect: jest.fn(),
  registerUser: jest.fn(),
});

jest.mock("next/navigation", () => ({ redirect: mockDeferred(() => mocks.redirect) }));
jest.mock("@/lib/auth", () => ({
  authenticateUser: mockDeferred(() => mocks.authenticateUser),
  createSession: mockDeferred(() => mocks.createSession),
  deleteSession: mockDeferred(() => mocks.deleteSession),
  registerUser: mockDeferred(() => mocks.registerUser),
}));

import {
  loginAction,
  logoutAction,
  registerAction,
} from "@/app/actions/auth";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

const credentials = { identifier: "alice@example.com", password: "password123" };
const user = { id: "user-1", username: "alice", theme: "SYSTEM" };
const initialAuthState = { error: null };

describe("authentication actions", () => {
  beforeEach(() => {
    mocks.authenticateUser.mockResolvedValue(user);
    mocks.registerUser.mockResolvedValue(user);
  });

  it("validates login data", async () => {
    await expect(loginAction(initialAuthState, form({ identifier: "x", password: "short" }))).resolves.toEqual({
      error: "Renseignez un identifiant et un mot de passe de 8 caractères.",
    });
  });

  it("rejects unknown credentials", async () => {
    mocks.authenticateUser.mockResolvedValue(null);
    await expect(loginAction(initialAuthState, form(credentials))).resolves.toEqual({
      error: "Identifiant ou mot de passe incorrect.",
    });
  });

  it("handles login infrastructure errors", async () => {
    mocks.authenticateUser.mockRejectedValue(new Error("database"));
    await expect(loginAction(initialAuthState, form(credentials))).resolves.toEqual({
      error: "Connexion momentanément indisponible.",
    });
  });

  it("creates a session and redirects after login", async () => {
    await loginAction(initialAuthState, form(credentials));
    expect(mocks.createSession).toHaveBeenCalledWith("user-1");
    expect(mocks.redirect).toHaveBeenCalledWith("/workspace");
  });

  it("validates registration data", async () => {
    await expect(registerAction(initialAuthState, form({ email: "alice@example.com", username: "a", password: credentials.password }))).resolves.toEqual({
      error: "Vérifiez votre username, votre e-mail et votre mot de passe.",
    });
  });

  it("rejects duplicate accounts", async () => {
    mocks.registerUser.mockResolvedValue(null);
    await expect(registerAction(initialAuthState, form({ email: "alice@example.com", username: "alice", password: credentials.password }))).resolves.toEqual({
      error: "Un compte utilise déjà cet e-mail.",
    });
  });

  it("handles registration infrastructure errors", async () => {
    mocks.registerUser.mockRejectedValue(new Error("database"));
    await expect(registerAction(initialAuthState, form({ email: "alice@example.com", username: "alice", password: credentials.password }))).resolves.toEqual({
      error: "Création du compte momentanément indisponible.",
    });
  });

  it("creates a session and redirects after registration", async () => {
    await registerAction(initialAuthState, form({ email: "alice@example.com", username: "alice", password: credentials.password }));
    expect(mocks.createSession).toHaveBeenCalledWith("user-1");
    expect(mocks.redirect).toHaveBeenCalledWith("/workspace");
  });

  it("deletes the session when logging out", async () => {
    await logoutAction();
    expect(mocks.deleteSession).toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/");
  });
});
