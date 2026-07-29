// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authState: { error: null as string | null },
  pending: false,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useActionState: () => [mocks.authState, vi.fn()],
  };
});

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return {
    ...actual,
    useFormStatus: () => ({ pending: mocks.pending }),
  };
});

import { AuthPanel } from "@/components/auth-panel";

describe("AuthPanel", () => {
  beforeEach(() => {
    mocks.authState.error = null;
    mocks.pending = false;
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(cleanup);

  it("switches between login and registration", () => {
    render(<AuthPanel />);
    expect(screen.getByRole("heading").textContent).toContain("Bon retour");
    expect(screen.getByLabelText("E-mail ou nom d’utilisateur")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Se connecter" })).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Inscription" }));
    expect(screen.getByRole("heading").textContent).toContain("premier atlas");
    expect(screen.getByLabelText("Nom d’utilisateur")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Créer mon espace" })).toBeTruthy();
  });

  it("displays action errors and pending buttons in both forms", () => {
    mocks.authState.error = "Erreur de test";
    mocks.pending = true;
    render(<AuthPanel />);

    expect(screen.getByRole("alert").textContent).toBe("Erreur de test");
    expect((screen.getByRole("button", { name: "Patientez…" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("tab", { name: "Inscription" }));
    expect(screen.getByRole("alert").textContent).toBe("Erreur de test");
    expect(screen.getByRole("button", { name: "Patientez…" })).toBeTruthy();
  });

  it("checks username and email availability dynamically", async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = String(input);
      return new Response(JSON.stringify({
        emailAvailable: url.includes("email=") ? true : null,
        usernameAvailable: url.includes("username=") ? false : null,
      }));
    });
    render(<AuthPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Inscription" }));

    const username = screen.getByLabelText("Nom d’utilisateur");
    fireEvent.change(username, { target: { value: "alice" } });
    fireEvent.blur(username);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Déjà utilisé"));
    expect((username as HTMLInputElement).validationMessage).toContain("déjà utilisé");

    const email = screen.getByLabelText("Adresse e-mail");
    fireEvent.change(email, { target: { value: "new@example.com" } });
    fireEvent.blur(email);
    await waitFor(() => expect(screen.getByText("Disponible")).toBeTruthy());
  });

  it("ignores invalid values and recovers from availability failures", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 503 }));
    render(<AuthPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Inscription" }));

    const username = screen.getByLabelText("Nom d’utilisateur");
    fireEvent.change(username, { target: { value: "!" } });
    fireEvent.blur(username);
    expect(fetch).not.toHaveBeenCalled();

    fireEvent.change(username, { target: { value: "valid_name" } });
    fireEvent.blur(username);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByText("Disponible")).toBeNull();
  });
});
