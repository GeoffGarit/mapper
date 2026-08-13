/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  state: { error: null as string | null, success: null as string | null },
  pending: false,
});

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return { ...actual, useActionState: () => [mocks.state, jest.fn(), mocks.pending] };
});
jest.mock("react-dom", () => {
  const actual = jest.requireActual<typeof import("react-dom")>("react-dom");
  return { ...actual, useFormStatus: () => ({ pending: mocks.pending }) };
});

import { CreateMapForm } from "@/components/create-map-form";
import { DeleteMapButton } from "@/components/delete-map-button";
import { EditMapForm } from "@/components/edit-map-form";
import { InviteMapForm } from "@/components/invite-map-form";

describe("map forms", () => {
  beforeEach(() => {
    mocks.state.error = null;
    mocks.state.success = null;
    mocks.pending = false;
    delete document.documentElement.dataset.theme;
    stubGlobal("confirm", jest.fn(() => true));
  });
  afterEach(cleanup);

  it("renders private creation defaults", () => {
    const { container } = render(<CreateMapForm />);
    expect(screen.getByLabelText("Nom")).toBeTruthy();
    expect((screen.getByLabelText("Confidentialité") as HTMLSelectElement).value).toBe("PRIVATE");
    expect(screen.getByRole("button", { name: "Créer la carte" })).toBeTruthy();
    fireEvent.submit(container.querySelector("form")!);
    expect((container.querySelector('input[name="defaultThemeId"]') as HTMLInputElement).value).toBe("mapper-light");
  });

  it("renders creation errors and pending state", () => {
    mocks.state.error = "Erreur";
    mocks.pending = true;
    render(<CreateMapForm />);
    expect(screen.getByRole("alert").textContent).toBe("Erreur");
    expect((screen.getByRole("button", { name: "Création…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("captures the resolved interface theme for a new map", () => {
    document.documentElement.dataset.theme = "dark";
    const { container } = render(<CreateMapForm />);
    const creationForm = container.querySelector("form")!;
    fireEvent.submit(creationForm);
    expect((container.querySelector('input[name="defaultThemeId"]') as HTMLInputElement).value).toBe("mapper-dark");
  });

  it("renders invitation roles", () => {
    render(<InviteMapForm mapId="map-1" />);
    expect(screen.getByLabelText("E-mail de l’invité")).toBeTruthy();
    expect((screen.getByLabelText("Droit accordé") as HTMLSelectElement).value).toBe("VIEWER");
    fireEvent.change(screen.getByLabelText("Droit accordé"), { target: { value: "EDITOR" } });
    expect((screen.getByLabelText("Droit accordé") as HTMLSelectElement).value).toBe("EDITOR");
  });

  it("renders invitation feedback and pending state", () => {
    mocks.state.error = "Erreur invitation";
    mocks.state.success = "Invitation enregistrée";
    mocks.pending = true;
    render(<InviteMapForm mapId="map-1" />);
    expect(screen.getByRole("alert").textContent).toBe("Erreur invitation");
    expect(screen.getByRole("status").textContent).toBe("Invitation enregistrée");
    expect((screen.getByRole("button", { name: "Invitation…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("renders an editable map with saved values", () => {
    render(<EditMapForm map={{ id: "map-1", name: "Eldoria", description: "Ancienne", visibility: "PUBLIC" }} />);
    expect((screen.getByLabelText("Nom") as HTMLInputElement).value).toBe("Eldoria");
    expect((screen.getByLabelText("Description") as HTMLTextAreaElement).value).toBe("Ancienne");
    expect((screen.getByLabelText("Confidentialité") as HTMLSelectElement).value).toBe("PUBLIC");
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeTruthy();
  });

  it("renders edit feedback and pending state", () => {
    mocks.state.error = "Erreur édition";
    mocks.state.success = "Carte enregistrée";
    mocks.pending = true;
    render(<EditMapForm map={{ id: "map-1", name: "Eldoria", description: "", visibility: "PRIVATE" }} />);
    expect(screen.getByRole("alert").textContent).toBe("Erreur édition");
    expect(screen.getByRole("status").textContent).toBe("Carte enregistrée");
    expect((screen.getByRole("button", { name: "Enregistrement…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("asks for confirmation before deleting a map", () => {
    render(<DeleteMapButton mapId="map-1" mapName="Eldoria" />);
    fireEvent.submit(screen.getByRole("button", { name: "Supprimer" }).closest("form")!);
    expect(confirm).toHaveBeenCalledWith("Supprimer définitivement « Eldoria » ?");
  });

  it("cancels deletion when confirmation is refused", () => {
    jest.mocked(confirm).mockReturnValue(false);
    render(<DeleteMapButton mapId="map-1" mapName="Eldoria" />);
    const form = screen.getByRole("button", { name: "Supprimer" }).closest("form")!;
    const event = new Event("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
