/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  state: { error: null as string | null, success: null as string | null },
  pending: false,
  createRoadPreset: jest.fn(),
  updateRoadPreset: jest.fn(),
  deleteRoadPreset: jest.fn(),
  importMapTheme: jest.fn(),
  deleteMapTheme: jest.fn(),
});
jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return { ...actual, useActionState: () => [mocks.state, jest.fn(), mocks.pending] };
});
jest.mock("react-dom", () => {
  const actual = jest.requireActual<typeof import("react-dom")>("react-dom");
  return { ...actual, useFormStatus: () => ({ pending: mocks.pending }) };
});
jest.mock("@/app/actions/admin", () => ({
  updateAdminUserAction: jest.fn(),
  deleteAdminUserAction: jest.fn(),
  updateAdminMapVisibilityAction: jest.fn(),
  deleteAdminMapAction: jest.fn(),
  createAdminRoadPresetAction: mockDeferred(() => mocks.createRoadPreset),
  updateAdminRoadPresetAction: mockDeferred(() => mocks.updateRoadPreset),
  deleteAdminRoadPresetAction: mockDeferred(() => mocks.deleteRoadPreset),
  importAdminMapThemeAction: mockDeferred(() => mocks.importMapTheme),
  deleteAdminMapThemeAction: mockDeferred(() => mocks.deleteMapTheme),
}));

import { AdminMapThemeManager } from "@/components/admin-map-theme-manager";
import { AdminMapCard } from "@/components/admin-map-card";
import { AdminRoadPresetManager } from "@/components/admin-road-preset-manager";
import { AdminUserCard } from "@/components/admin-user-card";
import type { RoadPresetData } from "@/lib/road-presets";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

const user = { id: "user-1", email: "alice@example.com", username: "alice", admin: false, createdAt: "2 juil. 2026", mapCount: 2, sessionCount: 1, current: false };
const map = { id: "map-1", name: "Eldoria", description: "Ancien monde", visibility: "PUBLIC" as const, creatorUsername: "alice", creatorEmail: "alice@example.com", updatedAt: "3 juil. 2026", invitationCount: 2 };
const roadPresets: RoadPresetData[] = [
  { id: "pedestrian", name: "Chemin", category: "PEDESTRIAN", lanesForward: 1, lanesBackward: 0, divided: false, medianWidth: 0, medianType: "NONE", sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 6, isCustom: false },
  { id: "urban", name: "Boulevard", category: "URBAN", lanesForward: 2, lanesBackward: 1, divided: true, medianWidth: 3, medianType: "PLANTED", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 50, isCustom: false },
  { id: "rural", name: "Route", category: "RURAL", lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE", sidewalkLeft: false, sidewalkRight: false, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 80, isCustom: false },
];

describe("admin controls", () => {
  beforeEach(() => {
    mocks.state.error = null;
    mocks.state.success = null;
    mocks.pending = false;
    mocks.createRoadPreset.mockReset();
    mocks.updateRoadPreset.mockReset();
    mocks.deleteRoadPreset.mockReset();
    mocks.importMapTheme.mockReset();
    mocks.deleteMapTheme.mockReset();
    stubGlobal("confirm", jest.fn(() => true));
  });
  afterEach(() => { cleanup(); restoreGlobals(); });

  it("edits and deletes a regular user after confirmation", () => {
    render(<AdminUserCard user={user} />);
    expect((screen.getByLabelText("Username") as HTMLInputElement).value).toBe("alice");
    expect((screen.getByLabelText("E-mail") as HTMLInputElement).value).toBe("alice@example.com");
    expect(screen.getByText("2 cartes")).toBeTruthy();
    expect(screen.getByText("1 session")).toBeTruthy();
    fireEvent.submit(screen.getByRole("button", { name: "Supprimer le compte" }).closest("form")!);
    expect(confirm).toHaveBeenCalledWith("Supprimer définitivement le compte @alice et toutes ses cartes ?");
  });

  it("protects the current admin and renders feedback and pending state", () => {
    mocks.state.error = "Erreur compte";
    mocks.state.success = "Compte enregistré";
    mocks.pending = true;
    render(<AdminUserCard user={{ ...user, id: "admin-1", username: "root", admin: true, mapCount: 1, sessionCount: 2, current: true }} />);
    expect(screen.getByText("Admin")).toBeTruthy();
    expect(screen.getByText("1 carte")).toBeTruthy();
    expect(screen.getByText("2 sessions")).toBeTruthy();
    expect(screen.getByText(/propre compte/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Supprimer le compte" })).toBeNull();
    expect(screen.getByRole("alert").textContent).toBe("Erreur compte");
    expect(screen.getByRole("status").textContent).toBe("Compte enregistré");
    expect((screen.getByRole("button", { name: "Enregistrement…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("cancels user deletion when confirmation is refused", () => {
    jest.mocked(confirm).mockReturnValue(false);
    render(<AdminUserCard user={{ ...user, mapCount: 0, sessionCount: 0 }} />);
    expect(screen.getByText("0 cartes")).toBeTruthy();
    expect(screen.getByText("0 sessions")).toBeTruthy();
    const form = screen.getByRole("button", { name: "Supprimer le compte" }).closest("form")!;
    const event = new Event("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("moderates and deletes a map after confirmation", () => {
    render(<AdminMapCard map={map} />);
    expect((screen.getByLabelText("Statut de publication") as HTMLSelectElement).value).toBe("PUBLIC");
    expect(screen.getByText("Ancien monde")).toBeTruthy();
    expect(screen.getByText(/2 invitations/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ouvrir" }).getAttribute("href")).toBe("/maps/map-1");
    fireEvent.submit(screen.getByRole("button", { name: "Supprimer la carte" }).closest("form")!);
    expect(confirm).toHaveBeenCalledWith("Supprimer définitivement la carte « Eldoria » ?");
  });

  it("renders map fallbacks, feedback, singular counts and pending state", () => {
    mocks.state.error = "Erreur carte";
    mocks.state.success = "Carte modérée";
    mocks.pending = true;
    render(<AdminMapCard map={{ ...map, description: "", visibility: "PRIVATE", invitationCount: 1 }} />);
    expect(screen.getByText("Aucune description.")).toBeTruthy();
    expect(screen.getByText(/1 invitation/)).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Erreur carte");
    expect(screen.getByRole("status").textContent).toBe("Carte modérée");
    expect((screen.getByRole("button", { name: "Modération…" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("cancels map deletion when confirmation is refused", () => {
    jest.mocked(confirm).mockReturnValue(false);
    render(<AdminMapCard map={{ ...map, invitationCount: 0 }} />);
    expect(screen.getByText(/0 invitations/)).toBeTruthy();
    const form = screen.getByRole("button", { name: "Supprimer la carte" }).closest("form")!;
    const event = new Event("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("creates a global road preset with every configurable road field", async () => {
    const created = { ...roadPresets[2], id: "created", name: "Nationale", lanesForward: 3, lanesBackward: 2, divided: true, medianWidth: 4, medianType: "PAVED" as const, sidewalkLeft: true, cycleTrackLeft: true, cycleTrackRight: true, defaultSpeed: 90 };
    mocks.createRoadPreset.mockResolvedValue({ error: null, preset: created });
    render(<AdminRoadPresetManager initialPresets={roadPresets} />);
    expect(screen.getByText("Presets routiers par défaut")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un preset" }));
    const category = screen.getByLabelText("Catégorie");
    fireEvent.change(category, { target: { value: "PEDESTRIAN" } });
    fireEvent.change(category, { target: { value: "URBAN" } });
    fireEvent.change(category, { target: { value: "RURAL" } });
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Nationale" } });
    fireEvent.change(screen.getByLabelText("Voies sens A"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Voies sens B"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Vitesse par défaut"), { target: { value: "90" } });
    fireEvent.click(screen.getByLabelText("Chaussées séparées"));
    fireEvent.change(screen.getByLabelText("Distance entre chaussées (m)"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Séparation"), { target: { value: "PAVED" } });
    fireEvent.click(screen.getByLabelText("Trottoir à gauche"));
    fireEvent.click(screen.getByLabelText("Trottoir à droite"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à gauche"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à droite"));
    fireEvent.click(screen.getByLabelText("Configuration autoroutière"));
    expect((screen.getByLabelText("Trottoir à gauche") as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText("Configuration autoroutière"));
    fireEvent.click(screen.getByLabelText("Trottoir à gauche"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à gauche"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à droite"));
    fireEvent.change(screen.getByLabelText("Séparation"), { target: { value: "PAVED" } });
    fireEvent.submit(screen.getByRole("button", { name: "Créer le preset" }).closest("form")!);
    await waitFor(() => expect(mocks.createRoadPreset).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText("Nationale")).toBeTruthy());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("edits a global road preset and closes editors", async () => {
    mocks.updateRoadPreset.mockResolvedValue({ error: null, preset: { ...roadPresets[1], name: "Grand boulevard" } });
    render(<AdminRoadPresetManager initialPresets={roadPresets} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Modifier" })[1]);
    expect(screen.getByRole("dialog", { name: "Modifier Boulevard" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Grand boulevard" } });
    fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }).closest("form")!);
    await waitFor(() => expect(screen.getByText("Grand boulevard")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un preset" }));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un preset" }));
    fireEvent.click(screen.getByRole("button", { name: "Fermer l’éditeur" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows preset save and deletion errors and honors deletion confirmation", async () => {
    mocks.createRoadPreset.mockResolvedValue({ error: "Preset invalide", preset: null });
    mocks.deleteRoadPreset.mockResolvedValueOnce({ error: "Suppression refusée" }).mockResolvedValueOnce({ error: null });
    render(<AdminRoadPresetManager initialPresets={roadPresets} />);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter un preset" }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Test global" } });
    fireEvent.submit(screen.getByRole("button", { name: "Créer le preset" }).closest("form")!);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Preset invalide"));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    jest.mocked(confirm).mockReturnValueOnce(false);
    fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]);
    expect(mocks.deleteRoadPreset).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Suppression refusée"));
    fireEvent.click(screen.getAllByRole("button", { name: "Supprimer" })[0]);
    await waitFor(() => expect(screen.queryByText("Chemin")).toBeNull());
  });

  it("previews and imports SDK map themes", async () => {
    const custom = { ...BUILT_IN_MAP_THEMES[0], id: "studio-light", name: "Studio clair", author: undefined };
    mocks.importMapTheme.mockResolvedValue({ error: null, theme: custom });
    render(<AdminMapThemeManager initialThemes={[{ ...BUILT_IN_MAP_THEMES[0], builtIn: true }, { ...BUILT_IN_MAP_THEMES[1], builtIn: true }]} />);
    expect(screen.getByText("Mapper clair")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Éditeur graphique" }).getAttribute("href")).toBe("/sdk/editor");
    expect(screen.getByLabelText("Aperçu du thème Mapper clair")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Importer le thème" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Manifeste JSON"), { target: { value: JSON.stringify(custom) } });
    fireEvent.click(screen.getByRole("button", { name: "Importer le thème" }));
    await waitFor(() => expect(screen.getByText("Studio clair")).toBeTruthy());
    expect(mocks.importMapTheme).toHaveBeenCalledWith(JSON.stringify(custom));
    expect(screen.getByText("Tiers · auteur inconnu")).toBeTruthy();
    expect(screen.getByText("Sombre")).toBeTruthy();
  });

  it("reads theme files and displays import errors", async () => {
    mocks.importMapTheme.mockResolvedValue({ error: "Manifeste invalide", theme: null });
    render(<AdminMapThemeManager initialThemes={[]} />);
    const input = screen.getByLabelText("Fichier de thème");
    fireEvent.change(input, { target: { files: [] } });
    fireEvent.change(input, { target: { files: [{ text: () => Promise.resolve("{}") }] } });
    await waitFor(() => expect((screen.getByLabelText("Manifeste JSON") as HTMLTextAreaElement).value).toBe("{}"));
    fireEvent.click(screen.getByRole("button", { name: "Importer le thème" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Manifeste invalide"));
  });

  it("deletes only confirmed custom themes and reports failures", async () => {
    const custom = { ...BUILT_IN_MAP_THEMES[0], id: "custom-light", name: "Custom clair", builtIn: false };
    mocks.deleteMapTheme.mockResolvedValueOnce({ error: "Thème utilisé" }).mockResolvedValueOnce({ error: null });
    render(<AdminMapThemeManager initialThemes={[{ ...BUILT_IN_MAP_THEMES[0], builtIn: true }, custom]} />);
    jest.mocked(confirm).mockReturnValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    expect(mocks.deleteMapTheme).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Thème utilisé"));
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    await waitFor(() => expect(screen.queryByText("Custom clair")).toBeNull());
  });
});
