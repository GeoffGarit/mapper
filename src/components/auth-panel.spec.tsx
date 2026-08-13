/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  authState: { error: null as string | null },
  pending: false,
});

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [mocks.authState, jest.fn()],
  };
});

jest.mock("react-dom", () => {
  const actual = jest.requireActual<typeof import("react-dom")>("react-dom");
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
    stubGlobal("fetch", jest.fn());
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
    jest.mocked(fetch).mockImplementation(async (input) => {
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
    jest.mocked(fetch).mockResolvedValue(new Response(null, { status: 503 }));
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
