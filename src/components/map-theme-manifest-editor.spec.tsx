/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

jest.mock("@/components/map-theme-preview", () => ({
  MapThemePreview: ({ theme }: { theme: { id: string; name: string } }) => <div data-testid="theme-preview" data-theme-id={theme.id}>{theme.name}</div>,
}));

import { MapThemeManifestEditor } from "@/components/map-theme-manifest-editor";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

const lightTheme = BUILT_IN_MAP_THEMES[0];
const darkTheme = BUILT_IN_MAP_THEMES[1];

describe("map theme manifest editor", () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: jest.fn().mockResolvedValue(undefined) } });
  });

  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  it("edits every manifest family and exports a validated JSON document", async () => {
    render(<MapThemeManifestEditor initialManifest={lightTheme} templates={[lightTheme, darkTheme]} />);

    expect(screen.getByText("Manifeste valide")).toBeTruthy();
    expect(screen.getByTestId("theme-preview").getAttribute("data-theme-id")).toBe("mapper-light");
    expect(screen.getByRole("link", { name: "Télécharger" }).getAttribute("download")).toBe("mapper-light.json");

    fireEvent.change(screen.getByLabelText("Modèle de départ"), { target: { value: "mapper-dark" } });
    expect(screen.getByText("Modèle « Mapper sombre » chargé.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Modèle de départ"), { target: { value: "missing-template" } });

    fireEvent.change(screen.getByLabelText("Identifiant"), { target: { value: "Bad ID" } });
    expect(screen.getByText("À corriger")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Copier le JSON" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Identifiant"), { target: { value: "studio-night" } });
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Studio nuit" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Une palette de test." } });
    fireEvent.change(screen.getByLabelText("Auteur"), { target: { value: "Studio" } });
    fireEvent.change(screen.getByLabelText("Auteur"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Licence"), { target: { value: "Apache-2.0" } });
    fireEvent.change(screen.getByLabelText("Licence"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Socle Mapper"), { target: { value: "LIGHT" } });

    fireEvent.change(screen.getByLabelText("Canevas · Accent"), { target: { value: "invalid" } });
    expect((screen.getByLabelText("Sélecteur Canevas · Accent") as HTMLInputElement).value).toBe("#000000");
    fireEvent.change(screen.getByLabelText("Sélecteur Canevas · Accent"), { target: { value: "#123456" } });
    fireEvent.change(screen.getByLabelText("Topographie · Forêt"), { target: { value: "#234567" } });
    fireEvent.change(screen.getByLabelText("Voirie · Chaussée"), { target: { value: "#345678" } });
    fireEvent.change(screen.getByLabelText("Effet par défaut"), { target: { value: "GRAVEL" } });
    fireEvent.click(screen.getByLabelText("Marquages de voie"));
    fireEvent.change(screen.getByLabelText("Tirets de voies"), { target: { value: "8 3" } });
    fireEvent.change(screen.getByLabelText("Tirets centraux"), { target: { value: "9 4" } });
    fireEvent.change(screen.getByLabelText("Épaisseur du contour"), { target: { value: "1.2" } });

    expect(screen.getByText("Manifeste valide")).toBeTruthy();
    expect(screen.getByTestId("theme-preview").textContent).toBe("Studio nuit");
    const json = (screen.getByLabelText("Manifeste JSON généré") as HTMLTextAreaElement).value;
    expect(JSON.parse(json)).toMatchObject({
      id: "studio-night",
      name: "Studio nuit",
      mode: "LIGHT",
      canvas: { accent: "#123456" },
      topography: { forest: "#234567" },
      roads: { surface: "#345678", surfaceEffect: "GRAVEL", showLaneMarkings: false, outlineWidth: 1.2 },
    });

    fireEvent.click(screen.getByRole("button", { name: "Copier le JSON" }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(json));
    await waitFor(() =>
      expect(
        screen.getByText("Manifeste copié dans le presse-papiers."),
      ).toBeTruthy(),
    );

    jest.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error("denied"));
    fireEvent.click(screen.getByRole("button", { name: "Copier le JSON" }));
    await waitFor(() => expect(screen.getByText("Copie impossible : sélectionnez le JSON ci-dessous.")).toBeTruthy());
  });

  it("imports valid manifests and rejects invalid or absent files", async () => {
    render(<MapThemeManifestEditor initialManifest={lightTheme} templates={[lightTheme, darkTheme]} />);
    const fileInput = screen.getByLabelText("Importer un JSON");

    fireEvent.change(fileInput, { target: { files: [] } });
    fireEvent.change(fileInput, { target: { files: [{ text: () => Promise.resolve("not json") }] } });
    await waitFor(() => expect(screen.getByText("Le fichier ne contient pas un manifeste SDK v1 valide.")).toBeTruthy());

    const customTheme = { ...lightTheme, id: "custom-theme", name: "Thème importé", topography: undefined };
    fireEvent.change(fileInput, { target: { files: [{ text: () => Promise.resolve(JSON.stringify(customTheme)) }] } });
    await waitFor(() => expect(screen.getByText("Manifeste « Thème importé » importé dans l’éditeur.")).toBeTruthy());
    expect((screen.getByLabelText("Modèle de départ") as HTMLSelectElement).value).toBe("custom");
    expect((screen.getByLabelText("Topographie · Forêt") as HTMLInputElement).value).toBe(lightTheme.topography?.forest);
    fireEvent.change(screen.getByLabelText("Topographie · Forêt"), { target: { value: "#456789" } });
    expect(JSON.parse((screen.getByLabelText("Manifeste JSON généré") as HTMLTextAreaElement).value).topography.forest).toBe("#456789");

    fireEvent.change(fileInput, { target: { files: [{ text: () => Promise.resolve(JSON.stringify(darkTheme)) }] } });
    await waitFor(() => expect((screen.getByLabelText("Modèle de départ") as HTMLSelectElement).value).toBe("mapper-dark"));
  });

  it("provides editor fallbacks without templates or topography", () => {
    const bareTheme = { ...lightTheme, id: "", name: "", topography: undefined };
    const editor = render(<MapThemeManifestEditor initialManifest={bareTheme} templates={[]} />);

    expect(screen.getByText("Thème sans nom")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Télécharger" }).getAttribute("download")).toBe("map-theme.json");
    expect((screen.getByLabelText("Topographie · Forêt") as HTMLInputElement).value).toBe("#166534");
    fireEvent.change(screen.getByLabelText("Topographie · Forêt"), { target: { value: "#56789a" } });
    expect(JSON.parse((screen.getByLabelText("Manifeste JSON généré") as HTMLTextAreaElement).value).topography.forest).toBe("#56789a");

    editor.unmount();
    render(<MapThemeManifestEditor initialManifest={lightTheme} templates={[]} />);
    expect((screen.getByLabelText("Topographie · Forêt") as HTMLInputElement).value).toBe(lightTheme.topography?.forest);
  });
});
