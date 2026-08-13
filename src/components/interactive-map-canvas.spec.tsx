/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockActions: any = ({
  create: jest.fn(),
  update: jest.fn(),
  createForest: jest.fn(),
  updateForest: jest.fn(),
  createRelief: jest.fn(),
  updateRelief: jest.fn(),
  createEraser: jest.fn(),
  createRoadPreset: jest.fn(),
  createRoadSegment: jest.fn(),
  updateRoadAxis: jest.fn(),
  deleteRoadAxis: jest.fn(),
  deleteRoadPreset: jest.fn(),
  deleteAll: jest.fn(),
  deleteAreas: jest.fn(),
  split: jest.fn(),
});
jest.mock("@/app/actions/maps", () => ({
  createWaterAreaAction: mockDeferred(() => mockActions.create),
  updateWaterAreaAction: mockDeferred(() => mockActions.update),
  createForestAreaAction: mockDeferred(() => mockActions.createForest),
  updateForestAreaAction: mockDeferred(() => mockActions.updateForest),
  createReliefAreaAction: mockDeferred(() => mockActions.createRelief),
  updateReliefAreaAction: mockDeferred(() => mockActions.updateRelief),
  createEraserStrokeAction: mockDeferred(() => mockActions.createEraser),
  createRoadPresetAction: mockDeferred(() => mockActions.createRoadPreset),
  createRoadSegmentAction: mockDeferred(() => mockActions.createRoadSegment),
  updateRoadAxisAction: mockDeferred(() => mockActions.updateRoadAxis),
  deleteRoadAxisAction: mockDeferred(() => mockActions.deleteRoadAxis),
  deleteRoadPresetAction: mockDeferred(() => mockActions.deleteRoadPreset),
  deleteAllMapObjectsAction: mockDeferred(() => mockActions.deleteAll),
  deleteMapAreasAction: mockDeferred(() => mockActions.deleteAreas),
  splitMapAreaAction: mockDeferred(() => mockActions.split),
}));

import { InteractiveMapCanvas } from "@/components/interactive-map-canvas";
import { BUILT_IN_ROAD_PRESETS } from "@/lib/road-presets";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

describe("InteractiveMapCanvas", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1024,
    });
    stubGlobal(
      "matchMedia",
      jest.fn(() => ({ matches: false })),
    );
    mockActions.create.mockResolvedValue({
      id: "new",
      name: "Étendue d'eau",
      description: "",
      brushShape: "ROUND",
      brushWidth: 48,
      points: [{ x: 0, y: 0 }],
    });
    mockActions.update.mockResolvedValue(true);
    mockActions.createForest.mockResolvedValue({
      id: "forest-new",
      name: "Forêt",
      description: "",
      brushShape: "ROUND",
      brushWidth: 48,
      points: [{ x: 0, y: 0 }],
    });
    mockActions.updateForest.mockResolvedValue(true);
    mockActions.createRelief.mockResolvedValue({
      id: "relief-new",
      name: "Relief",
      description: "",
      brushShape: "ROUND",
      brushWidth: 48,
      points: [{ x: 0, y: 0 }],
    });
    mockActions.updateRelief.mockResolvedValue(true);
    mockActions.deleteAll.mockResolvedValue(true);
    mockActions.deleteAreas.mockResolvedValue(true);
    mockActions.createEraser.mockResolvedValue({
      id: "eraser",
      scope: "ALL",
      brushShape: "ROUND",
      brushWidth: 48,
      points: [{ x: 0, y: 0 }],
      waterAreaIds: ["water"],
      forestAreaIds: ["forest"],
    });
    mockActions.createRoadPreset.mockImplementation(
      async (_mapId: string, input: object) => ({
        id: "custom-road",
        ...input,
      }),
    );
    mockActions.createRoadSegment.mockImplementation(
      async (_mapId: string, input: object) => [
        { id: "road-segment", name: "Axe routier", description: "", ...input },
      ],
    );
    mockActions.updateRoadAxis.mockResolvedValue(true);
    mockActions.deleteRoadAxis.mockResolvedValue(true);
    mockActions.deleteRoadPreset.mockResolvedValue(true);
    mockActions.split.mockImplementation(
      async ({
        areaId,
        fragments,
      }: {
        areaId: string;
        fragments: { x: number; y: number }[][];
      }) =>
        fragments.map((points, index) => ({
          id: `${areaId}-${index}`,
          name: "Fragment",
          description: "",
          brushShape: "ROUND",
          brushWidth: 20,
          points,
        })),
    );
  });
  afterEach(() => {
    cleanup();
    restoreGlobals();
    jest.restoreAllMocks();
  });

  it("starts centered at x 0, y 0 and zoom 10", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: 0.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("y: 0.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 10.00");
  });

  it("places the compact map theme control directly after navigation", () => {
    render(
      <InteractiveMapCanvas
        label="Carte"
        mapThemeControl={
          <button aria-label="Thème de la carte" type="button">
            Thème
          </button>
        }
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const navigation = screen.getByRole("button", { name: "Navigation" });
    const themeControl = screen.getByRole("button", {
      name: "Thème de la carte",
    });
    const themeControlSlot = navigation.parentElement?.querySelector(
      '[data-map-theme-control-slot="true"]',
    );
    expect(themeControlSlot?.firstElementChild).toBe(themeControl);
  });

  it("scopes the map theme away from Mapper toolbars and information panels", () => {
    const darkMapTheme = BUILT_IN_MAP_THEMES[1];
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1" mapTheme={darkMapTheme}>
        Contenu
      </InteractiveMapCanvas>,
    );

    const rendererTheme = document.getElementById("map-theme-map-1")!;
    const toolbar = screen.getByLabelText("Outils cartographiques");
    const information = screen.getByLabelText("Coordonnées de la vue");
    expect(rendererTheme.dataset.mapRendererTheme).toBe("true");
    expect(rendererTheme.style.getPropertyValue("--map-canvas")).toBe(darkMapTheme.canvas.canvas);
    expect(rendererTheme.style.getPropertyValue("--surface")).toBe("");
    expect(rendererTheme.contains(toolbar)).toBe(false);
    expect(rendererTheme.contains(information)).toBe(false);
  });

  it("changes road drawing and snap modes with documented keyboard shortcuts", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    const canvas = screen.getByLabelText("Carte");
    const speedInput = screen.getByLabelText("Vitesse maximale");
    const pressed = (name: string) =>
      screen.getByRole("button", { name }).getAttribute("aria-pressed");
    const shortcut = (name: string) =>
      screen.getByRole("button", { name }).querySelector("kbd")?.textContent;

    expect(shortcut("Segments droits")).toBe("D");
    expect(shortcut("Courbes")).toBe("C");
    expect(shortcut("Droit puis courbe automatique")).toBe("A");
    expect(shortcut("Tracé à main levée")).toBe("M");
    expect(shortcut("Rond-point")).toBe("O");
    expect(shortcut("Sans magnétisme")).toBe("X");
    expect(shortcut("Magnétisme sur la grille")).toBe("G");
    expect(shortcut("Magnétisme sur les routes")).toBe("R");

    fireEvent.keyDown(window, { key: "D" });
    expect(pressed("Segments droits")).toBe("true");
    fireEvent.keyDown(canvas, { key: "c" });
    expect(pressed("Courbes")).toBe("true");
    fireEvent.keyDown(window, { key: "a" });
    expect(pressed("Droit puis courbe automatique")).toBe("true");
    fireEvent.keyDown(window, { key: "o" });
    expect(pressed("Rond-point")).toBe("true");
    fireEvent.keyDown(window, { key: "m" });
    expect(pressed("Tracé à main levée")).toBe("true");
    fireEvent.keyDown(window, { key: "x" });
    expect(pressed("Sans magnétisme")).toBe("true");
    fireEvent.keyDown(window, { key: "g" });
    expect(pressed("Magnétisme sur la grille")).toBe("true");
    fireEvent.keyDown(window, { key: "r" });
    expect(pressed("Magnétisme sur les routes")).toBe("true");

    fireEvent.keyDown(speedInput, { key: "d" });
    expect(pressed("Tracé à main levée")).toBe("true");
    fireEvent.keyDown(window, { key: "d", altKey: true });
    fireEvent.keyDown(window, { key: "d", ctrlKey: true });
    fireEvent.keyDown(window, { key: "d", metaKey: true });
    fireEvent.keyDown(window, { key: "?" });
    expect(pressed("Tracé à main levée")).toBe("true");
  });

  it("zooms at the mouse position with the wheel", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.wheel(canvas, { clientX: 300, clientY: 100, deltaY: -100 });
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 11.00");
  });

  it("pans with a pointer and updates the cursor state", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(canvas.dataset.dragging).toBe("true");
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 120, clientY: 90 });
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: -20.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("y: 10.00");
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    expect(canvas.dataset.dragging).toBe("false");
  });

  it("coalesces rapid pan renders without losing the latest position", () => {
    const frames: FrameRequestCallback[] = [];
    stubGlobal("requestAnimationFrame", jest.fn((callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    }));
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 110, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 120, clientY: 100 });

    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Coordonnées de la vue").textContent).toContain("x: -10.00");
    act(() => frames[0](16));
    expect(screen.getByLabelText("Coordonnées de la vue").textContent).toContain("x: -20.00");
  });

  it("ignores pointer moves that did not start on the canvas", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.pointerMove(screen.getByLabelText("Carte"), {
      pointerId: 99,
      clientX: 20,
      clientY: 20,
    });
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: 0.00");
  });

  it("supports two-finger pinch zoom and returns to one-finger pan", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 300, clientY: 100 });
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 12.00");
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 110, clientY: 100 });
    fireEvent.pointerCancel(canvas, { pointerId: 1 });
    expect(canvas.dataset.dragging).toBe("false");
  });

  it("animates navigation to entered coordinates", () => {
    const frames: FrameRequestCallback[] = [];
    jest.spyOn(performance, "now").mockReturnValue(0);
    stubGlobal(
      "requestAnimationFrame",
      jest.fn((callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      }),
    );
    stubGlobal("cancelAnimationFrame", jest.fn());
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);

    fireEvent.change(screen.getByLabelText("Coordonnée x"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText("Coordonnée y"), {
      target: { value: "-20" },
    });
    fireEvent.change(screen.getByLabelText("Niveau de zoom z"), {
      target: { value: "12" },
    });
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));

    act(() => frames[0](350));
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: 87.50");
    act(() => frames[1](700));
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: 100.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("y: -20.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 12.00");
  });

  it("navigates immediately when reduced motion is requested", () => {
    stubGlobal(
      "matchMedia",
      jest.fn(() => ({ matches: true })),
    );
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.change(screen.getByLabelText("Coordonnée x"), {
      target: { value: "25" },
    });
    fireEvent.change(screen.getByLabelText("Niveau de zoom z"), {
      target: { value: "50" },
    });
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("x: 25.00");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 20.00");
  });

  it("keeps final outlines at a constant 1.5 screen pixels across zoom levels", () => {
    stubGlobal(
      "matchMedia",
      jest.fn(() => ({ matches: true })),
    );
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const waterOutline = document.querySelector(
      "#editor-map-water-final-outline feMorphology",
    )!;
    const selectedOutline = document.querySelector(
      "#selected-final-outline feMorphology",
    )!;
    const selectedGlow = document.querySelector(
      "#selected-final-outline feGaussianBlur",
    )!;
    const selectedFilter = document.querySelector("#selected-final-outline")!;
    expect(waterOutline.getAttribute("radius")).toBe("1.5");
    expect(selectedOutline.getAttribute("radius")).toBe("3");
    expect(selectedGlow.getAttribute("stdDeviation")).toBe("2");
    expect(selectedFilter.getAttribute("filterUnits")).toBe("userSpaceOnUse");
    expect(
      selectedFilter.querySelector('feMergeNode[in="SourceGraphic"]'),
    ).toBeNull();
    fireEvent.change(screen.getByLabelText("Niveau de zoom z"), {
      target: { value: "12" },
    });
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));
    expect(waterOutline.getAttribute("radius")).toBe("0.75");
    expect(selectedOutline.getAttribute("radius")).toBe("1.5");
    expect(selectedGlow.getAttribute("stdDeviation")).toBe("1");
  });

  it("reports invalid coordinate input", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.change(screen.getByLabelText("Coordonnée x"), {
      target: { value: "" },
    });
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));
    expect(screen.getByRole("alert").textContent).toBe(
      "Coordonnées invalides.",
    );
  });

  it("keeps coordinate form gestures from moving the canvas", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const form = screen.getByLabelText("Naviguer vers des coordonnées");
    fireEvent.pointerDown(form, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.wheel(form, { clientX: 20, clientY: 20, deltaY: -100 });
    expect(screen.getByLabelText("Carte").dataset.dragging).toBe("false");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 10.00");
  });

  it("switches between navigation, information and topography tools", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");

    expect(screen.getByText("Topographie")).toBeTruthy();
    expect(screen.getByText("Réseaux de transports")).toBeTruthy();
    expect(screen.getByText("Zonage")).toBeTruthy();
    expect(screen.getAllByText("À venir…")).toHaveLength(1);
    expect(screen.getByText("Routier").closest("button")).toBeTruthy();
    expect(screen.getByText("Itinéraire").closest("button")).toBeTruthy();
    expect(
      screen.getByText("Ferroviaire").closest('[data-tool-status="menu-only"]'),
    ).toBeTruthy();
    expect(screen.queryByText("Canaux")).toBeNull();
    expect(
      screen.queryByRole("toolbar", { name: "Préréglages routiers" }),
    ).toBeNull();
    expect(
      screen.getByText(
        "Glisser pour déplacer · Molette ou pincement pour zoomer",
      ),
    ).toBeTruthy();

    const topographyMenu = screen
      .getByText("Topographie")
      .closest("details") as HTMLDetailsElement;
    const transportMenu = screen
      .getByText("Réseaux de transports")
      .closest("details") as HTMLDetailsElement;
    const zoningMenu = screen
      .getByText("Zonage")
      .closest("details") as HTMLDetailsElement;
    expect(topographyMenu.open).toBe(true);
    expect(
      topographyMenu.contains(screen.getByRole("button", { name: "Gomme" })),
    ).toBe(true);
    expect(screen.queryByRole("button", { name: "Gomme générale" })).toBeNull();
    expect(transportMenu.open).toBe(false);
    fireEvent.click(screen.getByText("Zonage").closest("summary")!);
    expect(zoningMenu.open).toBe(true);
    expect(topographyMenu.open).toBe(false);
    fireEvent.click(screen.getByText("Zonage").closest("summary")!);
    expect(zoningMenu.open).toBe(true);
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    expect(transportMenu.open).toBe(true);
    expect(zoningMenu.open).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    const roadPresets = screen.getByRole("toolbar", {
      name: "Préréglages routiers",
    });
    expect(
      screen.queryByText(
        "Glisser pour déplacer · Molette ou pincement pour zoomer",
      ),
    ).toBeNull();
    const presetList = screen.getByRole("group", {
      name: "Liste des presets routiers",
    });
    expect(canvas.className).toContain("cursor-crosshair");
    expect(
      screen
        .getByRole("button", { name: "1 voie · sens unique" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "Créer un preset personnalisé" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Voies piétonnes" }));
    expect(
      screen.getByRole("button", { name: "Voie piétonne fine" }),
    ).toBeTruthy();
    expect(roadPresets.innerHTML).toContain("#EDE8D0");
    expect(roadPresets.innerHTML).toContain("#10ac84");
    fireEvent.click(
      screen.getByRole("button", { name: "Voies hors agglomération" }),
    );
    expect(
      screen.getByRole("button", { name: "Autoroute · 2 × 3 voies" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "2 × 2 voies · chaussées séparées" }),
    );
    expect(
      screen
        .getByRole("button", { name: "2 × 2 voies · chaussées séparées" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByText("Preset sélectionné").nextElementSibling?.textContent,
    ).toBe("2 × 2 voies · chaussées séparées");
    expect(
      screen.getByText("Preset sélectionné").parentElement?.className,
    ).toContain("w-52");
    expect(
      screen
        .getByRole("button", { name: "2 × 2 voies · chaussées séparées" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain(" m");
    expect(
      screen.getByText("Preset sélectionné").parentElement?.textContent,
    ).toContain("Largeur :");
    expect(
      screen
        .getByRole("button", { name: "Voies urbaines" })
        .querySelector("svg"),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Voies urbaines" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toBe("Voies urbaines");
    expect(presetList.className).toContain("overflow-x-scroll");
    expect(presetList.className).toContain("overflow-y-hidden");
    expect(presetList.className).toContain("h-20");
    expect(
      screen.getByRole("button", { name: "2 × 2 voies · chaussées séparées" })
        .parentElement?.className,
    ).toContain("w-24");
    expect(
      screen
        .getByRole("button", { name: "2 × 2 voies · chaussées séparées" })
        .querySelector("[data-road-preview]")
        ?.getAttribute("class"),
    ).toContain("h-[3.75rem]");
    expect(
      screen
        .getByRole("button", { name: "2 × 2 voies · chaussées séparées" })
        .querySelector("[data-road-preview]")
        ?.getAttribute("class"),
    ).toContain("scale-[1.3]");
    expect(
      roadPresets.querySelectorAll("[data-road-preview]").length,
    ).toBeGreaterThan(5);
    expect(roadPresets.innerHTML).not.toContain("#fbbf24");
    const speedInput = screen.getByLabelText(
      "Vitesse maximale",
    ) as HTMLInputElement;
    expect(speedInput.value).toBe("");
    expect(speedInput.placeholder).toBe("110");
    expect(
      screen.getByLabelText("Limitation de vitesse").className,
    ).not.toContain("speed-limit-sign");
    expect(
      screen
        .getByLabelText("Limitation de vitesse")
        .querySelector(".rounded-full")?.className,
    ).toContain("speed-limit-sign");
    fireEvent.change(speedInput, { target: { value: "" } });
    expect(
      screen.getByLabelText("Limitation de vitesse").textContent,
    ).toContain("110");
    fireEvent.blur(speedInput);
    expect(speedInput.value).toBe("");
    fireEvent.change(speedInput, { target: { value: "70" } });
    fireEvent.blur(speedInput);
    expect(speedInput.value).toBe("70");
    fireEvent.click(screen.getByRole("button", { name: "Voies urbaines" }));
    fireEvent.click(
      screen.getByRole("button", { name: "1 voie · sens unique" }),
    );
    expect(speedInput.value).toBe("70");
    expect(speedInput.placeholder).toBe("30");
    expect(
      screen.getByLabelText("Limitation de vitesse").textContent,
    ).toContain("70");
    const drawingMethods = screen.getByRole("toolbar", {
      name: "Méthode de tracé routier",
    });
    expect(drawingMethods.querySelectorAll('[role="tooltip"]')).toHaveLength(9);
    expect(
      screen
        .getByRole("button", { name: "Segments droits" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("entre des points");
    expect(
      screen
        .getByRole("button", { name: "Droit puis courbe automatique" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("presque alignée");
    expect(
      screen
        .getByRole("button", { name: "Magnétisme sur la grille" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("grille");
    expect(
      screen.queryByRole("button", { name: "Tracé parallèle" }),
    ).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Droit puis courbe automatique" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Courbes" }));
    expect(
      screen
        .getByRole("button", { name: "Courbes" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "Droit puis courbe automatique" }),
    );
    expect(
      screen
        .getByRole("button", { name: "Droit puis courbe automatique" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Tracé à main levée" }));
    expect(
      screen
        .getByRole("button", { name: "Tracé à main levée" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Rond-point" }));
    expect(
      screen
        .getByRole("button", { name: "Rond-point" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Rond-point" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("antihoraire");
    fireEvent.click(screen.getByRole("button", { name: "Segments droits" }));
    expect(
      screen
        .getByRole("button", { name: "Segments droits" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Magnétisme sur les routes" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Sans magnétisme" }));
    expect(
      screen
        .getByRole("button", { name: "Sans magnétisme" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "Magnétisme sur les routes" }),
    );
    expect(
      screen
        .getByRole("button", { name: "Magnétisme sur les routes" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "Magnétisme sur la grille" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Sans magnétisme" }));
    expect(drawingMethods).toBeTruthy();
    fireEvent.pointerDown(roadPresets, {
      pointerId: 100,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.wheel(roadPresets, { deltaY: -100 });
    expect(canvas.dataset.dragging).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    expect(
      screen.queryByRole("toolbar", { name: "Préréglages routiers" }),
    ).toBeNull();
    expect(
      screen.getByText(
        "Glisser pour déplacer · Molette ou pincement pour zoomer",
      ),
    ).toBeTruthy();
    expect(canvas.className).toContain("cursor-grab");
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 10, clientY: 10 });
    expect(canvas.dataset.dragging).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 200,
      clientY: 100,
    });
    expect(canvas.className).toContain("cursor-crosshair");
    fireEvent.click(screen.getByRole("button", { name: "Relief" }));
    expect(
      screen
        .getByRole("button", { name: "Relief" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Forêts" }));
    expect(
      screen
        .getByRole("button", { name: "Forêts" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    expect(canvas.className).toContain("cursor-grab");
  });

  it("places route points on vehicle roads and displays the fastest journey", () => {
    const routeRoad = {
      id: "route-road",
      name: "Avenue du trajet",
      description: "",
      preset: BUILT_IN_ROAD_PRESETS.find((preset) => preset.id === "urban-two-way-2")!,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [{ x: -80, y: 0 }, { x: 80, y: 0 }],
    };
    render(<InteractiveMapCanvas initialRoadSegments={[routeRoad]} label="Carte">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, width: 400, height: 200, right: 400, bottom: 200, x: 0, y: 0, toJSON: () => ({}),
    });

    fireEvent.click(screen.getByText("Réseaux de transports").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: "Itinéraire" }));
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("Cliquez sur une route pour placer le départ");
    fireEvent.pointerMove(canvas, { pointerId: 81, clientX: 150, clientY: 100 });
    expect(canvas.querySelector('[data-route-point="hover"]')).toBeTruthy();
    fireEvent.pointerDown(canvas, { pointerId: 81, button: 0, clientX: 150, clientY: 100 });
    expect(canvas.querySelector('[data-route-point="start"]')).toBeTruthy();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("Cliquez sur une route pour ajouter une étape");
    fireEvent.pointerDown(screen.getByLabelText("Calcul d’itinéraire"));
    fireEvent.wheel(screen.getByLabelText("Calcul d’itinéraire"));
    fireEvent.pointerDown(canvas, { pointerId: 82, button: 0, clientX: 250, clientY: 100 });
    expect(canvas.querySelector('[data-route-point="end"]')).toBeTruthy();
    expect(canvas.querySelector('[data-road-route="fastest"]')).toBeTruthy();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("100 m");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("12 s");
    expect(canvas.querySelector('[data-route-close-target="origin"]')).toBeTruthy();
    fireEvent.pointerDown(canvas, { pointerId: 89, button: 0, clientX: 150, clientY: 100 });
    expect(canvas.querySelector('[data-route-closed="true"]')).toBeTruthy();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("Boucle terminée au point A");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 tronçons");
    fireEvent.pointerMove(canvas, { pointerId: 89, clientX: 200, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 89, button: 0, clientX: 200, clientY: 100 });
    expect(canvas.querySelector('[data-route-point-index="2"]')).toBeNull();
    expect(canvas.querySelector('[data-route-point="hover"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Annuler la fermeture" }));
    expect(canvas.querySelector('[data-route-closed="true"]')).toBeNull();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("Ajoutez une étape ou cliquez sur A pour terminer");
    fireEvent.pointerDown(canvas, { pointerId: 90, button: 0, clientX: 200, clientY: 100 });
    expect(canvas.querySelector('[data-route-point="via"]')).toBeTruthy();
    expect(canvas.querySelector('[data-route-point-index="2"]')).toBeTruthy();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 tronçons");
    fireEvent.click(screen.getByRole("button", { name: "Annuler le dernier" }));
    expect(canvas.querySelector('[data-route-point-index="2"]')).toBeNull();

    fireEvent.pointerDown(canvas, { pointerId: 83, button: 0, clientX: 10, clientY: 10 });
    expect(screen.getByRole("alert").textContent).toBe("Aucune infrastructure routière à proximité.");
    fireEvent.click(screen.getByRole("button", { name: "Effacer" }));
    expect(canvas.querySelector('[data-route-point="start"]')).toBeNull();
    fireEvent.pointerDown(canvas, { pointerId: 84, button: 2, clientX: 150, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 85, button: 1, clientX: 150, clientY: 100 });
    fireEvent.contextMenu(canvas);
    for (let index = 0; index < 27; index += 1) {
      fireEvent.pointerDown(canvas, { pointerId: 100 + index, button: 0, clientX: index === 0 ? 130 : 200, clientY: 100 });
    }
    expect(screen.getAllByText("P27")).toHaveLength(2);
    fireEvent.contextMenu(canvas);
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    expect(screen.queryByLabelText("Calcul d’itinéraire")).toBeNull();
  });

  it("routes pedestrians only on dedicated paths and protected crossings", () => {
    const pedestrianPreset = BUILT_IN_ROAD_PRESETS.find((preset) => preset.id === "pedestrian-path")!;
    const vehiclePreset = { ...BUILT_IN_ROAD_PRESETS.find((preset) => preset.id === "urban-two-way-2")!, sidewalkLeft: false, sidewalkRight: false };
    const roads = [
      { id: "footway", name: "Chemin", description: "", preset: pedestrianPreset, speed: 6, method: "STRAIGHT" as const, points: [{ x: -80, y: 0 }, { x: 80, y: 0 }] },
      { id: "crossing-one", name: "Rue 1", description: "", preset: vehiclePreset, speed: 50, method: "STRAIGHT" as const, points: [{ x: -30, y: -50 }, { x: -30, y: 50 }] },
      { id: "crossing-two", name: "Rue 2", description: "", preset: vehiclePreset, speed: 50, method: "STRAIGHT" as const, points: [{ x: 30, y: -50 }, { x: 30, y: 50 }] },
      { id: "isolated-footway", name: "Chemin isolé", description: "", preset: pedestrianPreset, speed: 6, method: "STRAIGHT" as const, points: [{ x: -80, y: 40 }, { x: 80, y: 40 }] },
    ];
    render(<InteractiveMapCanvas initialRoadSegments={roads} label="Carte piétonne">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte piétonne");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 200, right: 400, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });

    fireEvent.click(screen.getByText("Réseaux de transports").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: "Itinéraire" }));
    fireEvent.click(screen.getByRole("button", { name: "Mode piéton" }));
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("voie piétonne ou un trottoir");
    expect((screen.getByLabelText("Vitesse de marche") as HTMLInputElement).value).toBe("5");

    fireEvent.pointerDown(canvas, { pointerId: 191, button: 0, clientX: 10, clientY: 10 });
    expect(screen.getByRole("alert").textContent).toBe("Aucune voie piétonne ni aucun trottoir à proximité.");
    fireEvent.pointerMove(canvas, { pointerId: 192, clientX: 150, clientY: 100 });
    expect(canvas.querySelector('[data-route-point="hover"]')).toBeTruthy();
    fireEvent.pointerDown(canvas, { pointerId: 192, button: 0, clientX: 150, clientY: 100 });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("pour ajouter une étape");
    fireEvent.pointerDown(canvas, { pointerId: 193, button: 0, clientX: 250, clientY: 100 });

    expect(canvas.querySelector('[data-road-route="fastest"][data-route-mode="pedestrian"]')).toBeTruthy();
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("100 m");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 passages piétons");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("1 min");
    fireEvent.change(screen.getByLabelText("Vitesse de marche"), { target: { value: "4" } });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 min");
    fireEvent.change(screen.getByLabelText("Vitesse de marche"), { target: { value: "0" } });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("1 min");
    fireEvent.pointerDown(canvas, { pointerId: 194, button: 0, clientX: 200, clientY: 100 });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 tronçons");

    fireEvent.click(screen.getByRole("button", { name: "Mode véhicule" }));
    fireEvent.click(screen.getByRole("button", { name: "Mode piéton" }));
    fireEvent.pointerDown(canvas, { pointerId: 195, button: 0, clientX: 140, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 196, button: 0, clientX: 160, clientY: 100 });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("0 passage piéton");

    fireEvent.click(screen.getByRole("button", { name: "Mode véhicule" }));
    fireEvent.click(screen.getByRole("button", { name: "Mode piéton" }));
    fireEvent.pointerDown(canvas, { pointerId: 197, button: 0, clientX: 150, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 198, button: 0, clientX: 150, clientY: 140 });
    expect(screen.getByRole("alert").textContent).toBe("Aucun cheminement piéton relié par des passages protégés.");

    fireEvent.click(screen.getByRole("button", { name: "Mode véhicule" }));
    expect(canvas.querySelector('[data-route-point="start"]')).toBeNull();
    expect(screen.getByLabelText("Vitesse maximale du véhicule")).toBeTruthy();
  });

  it("reports multiple intersections and necessary left-lane changes", () => {
    const multiLane = { ...BUILT_IN_ROAD_PRESETS.find((preset) => preset.id === "urban-one-way-2")!, lanesForward: 3 };
    const roads = [
      { id: "lane-a", name: "A", description: "", preset: multiLane, speed: 50, method: "STRAIGHT" as const, points: [{ x: -100, y: 0 }, { x: 0, y: 0 }] },
      { id: "lane-b", name: "B", description: "", preset: multiLane, speed: 50, method: "STRAIGHT" as const, points: [{ x: 0, y: 0 }, { x: 0, y: -100 }] },
      { id: "lane-c", name: "C", description: "", preset: multiLane, speed: 50, method: "STRAIGHT" as const, points: [{ x: 0, y: -100 }, { x: -100, y: -100 }] },
    ];
    render(<InteractiveMapCanvas initialRoadSegments={roads} label="Carte multivoies">Contenu</InteractiveMapCanvas>);
    const canvas = screen.getByLabelText("Carte multivoies");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.click(screen.getByText("Réseaux de transports").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: "Itinéraire" }));
    fireEvent.pointerDown(canvas, { pointerId: 130, button: 0, clientX: 110, clientY: 150 });
    fireEvent.pointerDown(canvas, { pointerId: 131, button: 0, clientX: 110, clientY: 50 });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 carrefours");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 changements de voie");
  });

  it("reports long journeys and rejects travel against a one-way road", () => {
    const longRoad = {
      id: "long-road",
      name: "Longue route",
      description: "",
      preset: BUILT_IN_ROAD_PRESETS.find((preset) => preset.id === "urban-two-way-2")!,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [{ x: -800, y: 0 }, { x: 800, y: 0 }],
    };
    const firstRender = render(<InteractiveMapCanvas initialRoadSegments={[longRoad]} label="Carte longue">Contenu</InteractiveMapCanvas>);
    const longCanvas = screen.getByLabelText("Carte longue");
    jest.spyOn(longCanvas, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 1800, height: 200, right: 1800, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.click(screen.getByText("Réseaux de transports").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: "Itinéraire" }));
    fireEvent.pointerDown(longCanvas, { pointerId: 86, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(longCanvas, { pointerId: 87, button: 0, clientX: 1700, clientY: 100 });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("1,6 km");
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("2 min");
    expect((screen.getByLabelText("Vitesse maximale du véhicule") as HTMLInputElement).value).toBe("0");
    fireEvent.change(screen.getByLabelText("Vitesse maximale du véhicule"), { target: { value: "30" } });
    expect(screen.getByLabelText("Calcul d’itinéraire").textContent).toContain("3 min");

    firstRender.unmount();
    const oneWay = { ...longRoad, id: "one-way-route", preset: { ...longRoad.preset, lanesBackward: 0 }, points: [{ x: -80, y: 0 }, { x: 80, y: 0 }] };
    render(<InteractiveMapCanvas initialRoadSegments={[oneWay]} label="Carte à sens unique">Contenu</InteractiveMapCanvas>);
    const oneWayCanvas = screen.getByLabelText("Carte à sens unique");
    jest.spyOn(oneWayCanvas, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 200, right: 400, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.click(screen.getByText("Réseaux de transports").closest("summary")!);
    fireEvent.click(screen.getByRole("button", { name: "Itinéraire" }));
    fireEvent.pointerDown(oneWayCanvas, { pointerId: 88, button: 0, clientX: 250, clientY: 100 });
    fireEvent.pointerDown(oneWayCanvas, { pointerId: 89, button: 0, clientX: 150, clientY: 100 });
    expect(screen.getByRole("alert").textContent).toBe("Aucun trajet compatible avec les sens de circulation.");
  });

  it("draws scaled persistent roads by drag or two clicks and clears the tool", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie · sens unique",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const savedRoad = {
      id: "saved-road-segment",
      name: "Rue test",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: -20, y: 0 },
        { x: 20, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[savedRoad]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    expect(
      canvas.querySelector('[data-road-id="saved-road-segment"]'),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Sans magnétisme" }));
    expect(canvas.className).toContain("cursor-crosshair");
    fireEvent.pointerMove(canvas, {
      pointerId: 69,
      clientX: 190,
      clientY: 100,
    });

    fireEvent.pointerDown(canvas, {
      pointerId: 70,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 70,
      clientX: 300,
      clientY: 100,
    });
    expect(canvas.querySelector('[data-road-id="active-road"]')).toBeTruthy();
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 70,
        clientX: 300,
        clientY: 100,
      }),
    );
    expect(mockActions.createRoadSegment).toHaveBeenLastCalledWith(
      "map-1",
      expect.objectContaining({
        speed: 30,
        method: "STRAIGHT",
        points: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
      }),
    );
    expect(canvas.querySelector('[data-road-id="road-segment"]')).toBeTruthy();

    fireEvent.pointerDown(canvas, {
      pointerId: 71,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 71, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 250,
      clientY: 100,
    });
    expect(canvas.querySelector('[data-road-preview="true"]')).toBeTruthy();
    fireEvent.pointerDown(canvas, {
      pointerId: 72,
      button: 0,
      clientX: 300,
      clientY: 100,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 72,
        clientX: 300,
        clientY: 100,
      }),
    );
    expect(mockActions.createRoadSegment).toHaveBeenLastCalledWith(
      "map-1",
      expect.objectContaining({
        points: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
      }),
    );

    mockActions.createRoadSegment.mockResolvedValueOnce(null);
    fireEvent.pointerDown(canvas, {
      pointerId: 73,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 73,
      clientX: 230,
      clientY: 100,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 73,
        clientX: 230,
        clientY: 100,
      }),
    );
    fireEvent.pointerDown(canvas, {
      pointerId: 74,
      button: 0,
      clientX: 210,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 74, clientX: 210, clientY: 100 });
    fireEvent.pointerDown(canvas, {
      pointerId: 75,
      button: 0,
      clientX: 210,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 75, clientX: 210, clientY: 100 });
    fireEvent.pointerDown(canvas, {
      pointerId: 76,
      button: 1,
      clientX: 250,
      clientY: 100,
    });
    fireEvent.click(screen.getByRole("button", { name: "Quitter le tracé" }));
    expect(canvas.className).toContain("cursor-grab");

    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 77,
      button: 2,
      clientX: 200,
      clientY: 100,
    });
    expect(canvas.className).toContain("cursor-crosshair");
    fireEvent.contextMenu(canvas);
    expect(canvas.className).toContain("cursor-crosshair");
    fireEvent.contextMenu(canvas);
  });

  it("continues click-to-click roads and creates tangent curved segments", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie · sens unique",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const previous = {
      id: "previous",
      name: "Rue",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: -100, y: 0 },
        { x: 0, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[previous]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Courbes" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 80,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 80, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 300,
      clientY: 150,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 81,
      button: 0,
      clientX: 300,
      clientY: 150,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 81,
        clientX: 300,
        clientY: 150,
      }),
    );
    const created = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(created.method).toBe("CURVE");
    expect(created.points.length).toBeGreaterThan(16);
    expect(Math.abs(created.points[1].y)).toBeLessThan(
      Math.abs(created.points[1].x),
    );
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 350,
      clientY: 150,
    });
    expect(canvas.querySelector('[data-road-preview="true"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Segments droits" }));
    expect(canvas.querySelector('[data-road-preview="true"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Courbes" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 82,
      button: 0,
      clientX: 220,
      clientY: 80,
    });
    fireEvent.pointerMove(canvas, { pointerId: 82, clientX: 260, clientY: 60 });
    await act(async () =>
      fireEvent.pointerUp(canvas, { pointerId: 82, clientX: 260, clientY: 60 }),
    );
    expect(
      (
        mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
          points: unknown[];
        }
      ).points.length,
    ).toBeGreaterThan(16);
    fireEvent.click(screen.getByRole("button", { name: "Quitter le tracé" }));
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Courbes" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 83,
      button: 0,
      clientX: 180,
      clientY: 60,
    });
    fireEvent.pointerMove(canvas, { pointerId: 83, clientX: 160, clientY: 40 });
    await act(async () =>
      fireEvent.pointerUp(canvas, { pointerId: 83, clientX: 160, clientY: 40 }),
    );
  });

  it("draws straight then tangent curves while snapping near-aligned continuations straight", async () => {
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Droit puis courbe automatique" }),
    );
    mockActions.createRoadSegment.mockClear();

    fireEvent.pointerDown(canvas, {
      pointerId: 90,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 90, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 91,
      button: 0,
      clientX: 300,
      clientY: 100,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 91,
        clientX: 300,
        clientY: 100,
      }),
    );
    let input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("STRAIGHT");
    expect(input.points).toEqual([
      { x: 0, y: 0 },
      { x: 96, y: 0 },
    ]);

    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 350,
      clientY: 105,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 92,
      button: 0,
      clientX: 350,
      clientY: 105,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 92,
        clientX: 350,
        clientY: 105,
      }),
    );
    input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("STRAIGHT");
    expect(input.points).toHaveLength(2);

    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 350,
      clientY: 160,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 93,
      button: 0,
      clientX: 350,
      clientY: 160,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 93,
        clientX: 350,
        clientY: 160,
      }),
    );
    input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("CURVE");
    expect(input.points.length).toBeGreaterThan(16);
  });

  it("snaps to road endpoints with a curve tangent to both connected axes", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie · sens unique",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const previous = {
      id: "previous-snap",
      name: "Départ",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: -50, y: 0 },
        { x: 0, y: 0 },
      ],
    };
    const target = {
      id: "target-snap",
      name: "Arrivée",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: 100, y: 50 },
        { x: 150, y: 50 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[previous, target]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(
      screen
        .getByRole("button", { name: "Magnétisme sur les routes" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    mockActions.createRoadSegment.mockClear();

    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 297,
      clientY: 148,
    });
    expect(canvas.querySelector('[data-road-snap-cursor="true"]')).toBeTruthy();
    expect(canvas.className).toContain("cursor-none");
    fireEvent.pointerLeave(canvas);
    expect(canvas.querySelector('[data-road-snap-cursor="true"]')).toBeFalsy();

    fireEvent.pointerDown(canvas, {
      pointerId: 94,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 94, clientX: 200, clientY: 100 });
    expect(
      canvas.querySelector('[data-road-snap-target="origin"]'),
    ).toBeTruthy();
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 325,
      clientY: 148,
    });
    expect(canvas.querySelector('[data-road-snap-target="axis"]')).toBeTruthy();
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 297,
      clientY: 148,
    });
    expect(
      canvas.querySelector('[data-road-snap-target="start"]'),
    ).toBeTruthy();
    fireEvent.pointerDown(canvas, {
      pointerId: 95,
      button: 0,
      clientX: 297,
      clientY: 148,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 95,
        clientX: 297,
        clientY: 148,
      }),
    );

    const input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("CURVE");
    expect(input.points).toHaveLength(33);
    expect(input.points[0]).toEqual({ x: 0, y: 0 });
    expect(input.points.at(-1)).toEqual({ x: 100, y: 50 });
    expect(Math.abs(input.points[1].y)).toBeLessThan(
      Math.abs(input.points[1].x),
    );
    expect(
      Math.abs(input.points.at(-1)!.y - input.points.at(-2)!.y),
    ).toBeLessThan(Math.abs(input.points.at(-1)!.x - input.points.at(-2)!.x));
  });

  it("centers an intersection created on the body of a multi-lane road", async () => {
    const preset = {
      id: "urban-divided",
      name: "Chaussées séparées",
      category: "URBAN" as const,
      lanesForward: 2,
      lanesBackward: 2,
      divided: true,
      medianWidth: 4,
      medianType: "PAVED" as const,
      sidewalkLeft: false,
      sidewalkRight: false,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const target = {
      id: "intersection-target",
      name: "Axe principal",
      description: "",
      preset,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [
        { x: -100, y: 0 },
        { x: 100, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[target]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    mockActions.createRoadSegment.mockClear();

    fireEvent.pointerDown(canvas, {
      pointerId: 130,
      button: 0,
      clientX: 150,
      clientY: 50,
    });
    fireEvent.pointerUp(canvas, { pointerId: 130, clientX: 150, clientY: 50 });
    fireEvent.pointerMove(canvas, {
      pointerId: 131,
      clientX: 250,
      clientY: 107,
    });

    const snap = canvas.querySelector('[data-road-snap-target="axis"]');
    expect(snap?.getAttribute("data-road-snap-offset")).toBe("0");
    expect(snap?.getAttribute("cx")).toBe("50");
    expect(snap?.getAttribute("cy")).toBe("0");

    fireEvent.pointerDown(canvas, {
      pointerId: 131,
      button: 0,
      clientX: 250,
      clientY: 107,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 131,
        clientX: 250,
        clientY: 107,
      }),
    );
    const input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      points: { x: number; y: number }[];
    };
    expect(input.points.at(-1)).toEqual({ x: 50, y: 0 });
  });

  it("uses the current segment direction when an initial road snaps to an endpoint", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie · sens unique",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const target = {
      id: "only-target",
      name: "Arrivée",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: 100, y: 50 },
        { x: 150, y: 50 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[target]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    mockActions.createRoadSegment.mockClear();
    fireEvent.pointerDown(canvas, {
      pointerId: 96,
      button: 0,
      clientX: 350,
      clientY: 190,
    });
    fireEvent.pointerUp(canvas, { pointerId: 96, clientX: 350, clientY: 190 });
    fireEvent.pointerMove(canvas, {
      pointerId: 99,
      clientX: 298,
      clientY: 149,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 97,
      button: 0,
      clientX: 298,
      clientY: 149,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 97,
        clientX: 298,
        clientY: 149,
      }),
    );
    const points = (
      mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
        points: { x: number; y: number }[];
      }
    ).points;
    expect(points).toHaveLength(33);
    expect(points[1].x).toBeLessThan(points[0].x);
    expect(points[1].y).toBeLessThan(points[0].y);
    expect(points.at(-1)!.x - points.at(-2)!.x).toBeGreaterThan(0);
  });

  it("snaps the first point to either road endpoint and extends outward tangentially", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const target = {
      id: "extend-start",
      name: "Axe",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: 100, y: 50 },
        { x: 150, y: 50 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[target]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    mockActions.createRoadSegment.mockClear();
    fireEvent.pointerDown(canvas, {
      pointerId: 114,
      button: 0,
      clientX: 298,
      clientY: 149,
    });
    fireEvent.pointerUp(canvas, { pointerId: 114, clientX: 298, clientY: 149 });
    expect(
      canvas.querySelector('[data-road-snap-target="origin"]'),
    ).toBeTruthy();
    fireEvent.pointerMove(canvas, {
      pointerId: 115,
      clientX: 250,
      clientY: 150,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 115,
      button: 0,
      clientX: 250,
      clientY: 150,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 115,
        clientX: 250,
        clientY: 150,
      }),
    );
    const input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("STRAIGHT");
    expect(input.points).toEqual([
      { x: 100, y: 50 },
      { x: 50, y: 50 },
    ]);
  });

  it("snaps road points to the visible grid", async () => {
    localStorage.setItem("mapper-map-grid-visible", "false");
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Magnétisme sur la grille" }),
    );
    expect(canvas.dataset.gridVisible).toBe("true");
    expect(localStorage.getItem("mapper-map-grid-visible")).toBe("true");
    fireEvent.pointerDown(canvas, {
      pointerId: 110,
      button: 0,
      clientX: 207,
      clientY: 109,
    });
    fireEvent.pointerUp(canvas, { pointerId: 110, clientX: 207, clientY: 109 });
    fireEvent.pointerMove(canvas, {
      pointerId: 111,
      clientX: 246,
      clientY: 133,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 111,
      button: 0,
      clientX: 246,
      clientY: 133,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 111,
        clientX: 246,
        clientY: 133,
      }),
    );
    expect(
      (
        mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
          points: { x: number; y: number }[];
        }
      ).points,
    ).toEqual([
      { x: 0, y: 0 },
      { x: 32, y: 32 },
    ]);
  });

  it("also snaps the default road magnetism to nearby visible grid intersections", async () => {
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(
      screen
        .getByRole("button", { name: "Magnétisme sur les routes" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("intersections visibles de la grille");
    fireEvent.pointerMove(canvas, {
      pointerId: 116,
      clientX: 207,
      clientY: 107,
    });
    expect(canvas.querySelector('[data-road-snap-source="grid"]')).toBeTruthy();
    fireEvent.pointerDown(canvas, {
      pointerId: 116,
      button: 0,
      clientX: 207,
      clientY: 107,
    });
    fireEvent.pointerUp(canvas, { pointerId: 116, clientX: 207, clientY: 107 });
    fireEvent.pointerMove(canvas, {
      pointerId: 117,
      clientX: 239,
      clientY: 132,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 117,
      button: 0,
      clientX: 239,
      clientY: 132,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 117,
        clientX: 239,
        clientY: 132,
      }),
    );
    expect(
      (
        mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
          points: { x: number; y: number }[];
        }
      ).points,
    ).toEqual([
      { x: 0, y: 0 },
      { x: 32, y: 32 },
    ]);
  });

  it("does not use grid intersections from road magnetism while the grid is hidden", async () => {
    localStorage.setItem("mapper-map-grid-visible", "false");
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 118,
      button: 0,
      clientX: 207,
      clientY: 107,
    });
    fireEvent.pointerUp(canvas, { pointerId: 118, clientX: 207, clientY: 107 });
    fireEvent.pointerMove(canvas, {
      pointerId: 119,
      clientX: 239,
      clientY: 132,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 119,
      button: 0,
      clientX: 239,
      clientY: 132,
    });
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 119,
        clientX: 239,
        clientY: 132,
      }),
    );
    expect(
      (
        mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
          points: { x: number; y: number }[];
        }
      ).points,
    ).toEqual([
      { x: 7, y: 7 },
      { x: 39, y: 32 },
    ]);
  });

  it("draws a smoothed freehand road while keeping the road tool active", async () => {
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Tracé à main levée" }));
    mockActions.createRoadSegment.mockClear();
    fireEvent.pointerDown(canvas, {
      pointerId: 84,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 84,
      clientX: 201,
      clientY: 100,
    });
    fireEvent.pointerMove(canvas, { pointerId: 84, clientX: 215, clientY: 90 });
    fireEvent.pointerMove(canvas, {
      pointerId: 84,
      clientX: 230,
      clientY: 105,
    });
    expect(canvas.querySelector('[data-road-preview="true"]')).toBeTruthy();
    await act(async () =>
      fireEvent.pointerUp(canvas, {
        pointerId: 84,
        clientX: 240,
        clientY: 100,
      }),
    );
    const input = mockActions.createRoadSegment.mock.calls.at(-1)?.[1] as {
      method: string;
      points: { x: number; y: number }[];
    };
    expect(input.method).toBe("CURVE");
    expect(input.points.length).toBeGreaterThan(4);
    expect(canvas.className).toContain("cursor-crosshair");
    mockActions.createRoadSegment.mockClear();
    fireEvent.pointerDown(canvas, {
      pointerId: 85,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, { pointerId: 85, clientX: 200, clientY: 100 });
    expect(mockActions.createRoadSegment).not.toHaveBeenCalled();
  });

  it("previews and places a counterclockwise roundabout with a configurable inner radius", async () => {
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Rond-point" }));

    const radius = screen.getByLabelText(
      "Rayon intérieur du rond-point",
    ) as HTMLInputElement;
    expect(radius.value).toBe("");
    expect(Number(radius.placeholder)).toBeGreaterThanOrEqual(8);
    fireEvent.pointerMove(canvas, {
      pointerId: 120,
      clientX: 250,
      clientY: 100,
    });
    const preview = canvas.querySelector('[data-road-id="active-roundabout"]');
    expect(preview?.getAttribute("data-road-preview")).toBe("true");
    expect(
      preview?.querySelector('[data-road-feature="direction-arrow"]'),
    ).toBeTruthy();
    expect(preview?.querySelector("[data-road-end-treatment]")).toBeNull();

    fireEvent.change(radius, { target: { value: "12" } });
    mockActions.createRoadSegment.mockClear();
    await act(async () =>
      fireEvent.pointerDown(canvas, {
        pointerId: 120,
        button: 0,
        clientX: 250,
        clientY: 100,
      }),
    );
    const input = mockActions.createRoadSegment.mock.calls[0][1] as {
      method: string;
      points: { x: number; y: number }[];
      preset: {
        id: string;
        name: string;
        lanesForward: number;
        lanesBackward: number;
        divided: boolean;
      };
    };
    expect(input.method).toBe("CURVE");
    expect(input.preset).toMatchObject({
      id: "urban-one-way-1-roundabout",
      name: "Rond-point · 1 voie · sens unique",
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
    });
    expect(input.points).toHaveLength(97);
    expect(input.points.at(-1)).toEqual(input.points[0]);
    expect(input.points[1].y).toBeLessThan(input.points[0].y);
    expect(Math.hypot(input.points[0].x - 50, input.points[0].y)).toBeCloseTo(
      12 + 4.8 / 2,
    );

    fireEvent.pointerDown(canvas, {
      pointerId: 121,
      button: 2,
      clientX: 250,
      clientY: 100,
    });
    expect(
      canvas.querySelector('[data-road-id="active-roundabout"]'),
    ).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Rond-point" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    mockActions.createRoadSegment.mockResolvedValueOnce(null);
    await act(async () =>
      fireEvent.pointerDown(canvas, {
        pointerId: 122,
        button: 0,
        clientX: 200,
        clientY: 100,
      }),
    );
    expect(
      canvas.querySelectorAll('[data-road-id="road-segment"]'),
    ).toHaveLength(1);
  });

  it("snaps a roundabout center to the road centerline and clears the existing road from its island", async () => {
    const preset = {
      id: "existing-road",
      name: "Route existante",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const existingRoad = {
      id: "road-below",
      name: "Route existante",
      description: "",
      preset,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [
        { x: -100, y: 0 },
        { x: 100, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[existingRoad]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Rond-point" }));
    fireEvent.pointerMove(canvas, {
      pointerId: 123,
      clientX: 207,
      clientY: 104,
    });

    const snap = canvas.querySelector('[data-road-snap-source="road"]');
    expect(snap?.getAttribute("data-road-snap-offset")).toBe("0");
    expect(snap?.getAttribute("cy")).toBe("0");
    expect(
      canvas.querySelector('[data-roundabout-clearance="active-roundabout"]'),
    ).toBeTruthy();
    expect(
      canvas.querySelector('g[mask="url(#editor-map-roundabout-clearance)"]'),
    ).toBeTruthy();

    mockActions.createRoadSegment.mockClear();
    await act(async () =>
      fireEvent.pointerDown(canvas, {
        pointerId: 123,
        button: 0,
        clientX: 207,
        clientY: 104,
      }),
    );
    const points = (
      mockActions.createRoadSegment.mock.calls[0][1] as {
        points: { x: number; y: number }[];
      }
    ).points;
    expect(
      (Math.max(...points.map((point) => point.x)) +
        Math.min(...points.map((point) => point.x))) /
        2,
    ).toBeCloseTo(7);
    expect(
      (Math.max(...points.map((point) => point.y)) +
        Math.min(...points.map((point) => point.y))) /
        2,
    ).toBeCloseTo(0);
  });

  it("prioritizes the center of an existing junction when placing a roundabout", async () => {
    const preset = {
      id: "junction-road",
      name: "Route",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const roads = [
      {
        id: "horizontal",
        name: "Horizontale",
        description: "",
        preset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: -100, y: 0 },
          { x: 100, y: 0 },
        ],
      },
      {
        id: "vertical",
        name: "Verticale",
        description: "",
        preset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: 0, y: -100 },
          { x: 0, y: 100 },
        ],
      },
      {
        id: "vertical-neighbour",
        name: "Verticale voisine",
        description: "",
        preset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: 12, y: -100 },
          { x: 12, y: 100 },
        ],
      },
    ];
    render(
      <InteractiveMapCanvas
        initialRoadSegments={roads}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(screen.getByRole("button", { name: "Rond-point" }));
    fireEvent.pointerMove(canvas, {
      pointerId: 124,
      clientX: 202,
      clientY: 103,
    });
    expect(
      canvas
        .querySelector('[data-road-snap-source="road"]')
        ?.getAttribute("cx"),
    ).toBe("0");
    expect(
      canvas
        .querySelector('[data-road-snap-source="road"]')
        ?.getAttribute("cy"),
    ).toBe("0");

    mockActions.createRoadSegment.mockClear();
    await act(async () =>
      fireEvent.pointerDown(canvas, {
        pointerId: 124,
        button: 0,
        clientX: 202,
        clientY: 103,
      }),
    );
    const points = (
      mockActions.createRoadSegment.mock.calls[0][1] as {
        points: { x: number; y: number }[];
      }
    ).points;
    expect(
      (Math.max(...points.map((point) => point.x)) +
        Math.min(...points.map((point) => point.x))) /
        2,
    ).toBeCloseTo(0);
    expect(
      (Math.max(...points.map((point) => point.y)) +
        Math.min(...points.map((point) => point.y))) /
        2,
    ).toBeCloseTo(0);
  });

  it("snaps new roads to junction centers and to the roundabout centerline", async () => {
    const preset = {
      id: "junction-road",
      name: "Route",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const roundaboutPreset = {
      ...preset,
      id: "junction-road-roundabout",
      name: "Rond-point",
      lanesForward: 2,
      lanesBackward: 0,
      sidewalkRight: false,
    };
    const radius = 20;
    const roundabout = {
      id: "existing-roundabout",
      name: "Rond-point",
      description: "",
      preset: roundaboutPreset,
      speed: 30,
      method: "CURVE" as const,
      points: Array.from({ length: 65 }, (_, index) => ({
        x: Math.cos((-Math.PI * 2 * index) / 64) * radius,
        y: Math.sin((-Math.PI * 2 * index) / 64) * radius,
      })),
    };
    roundabout.points[roundabout.points.length - 1] = roundabout.points[0];
    const roundaboutFragments = [
      {
        ...roundabout,
        id: "roundabout-fragment-a",
        points: roundabout.points.slice(0, 33),
      },
      {
        ...roundabout,
        id: "roundabout-fragment-b",
        points: roundabout.points.slice(32),
      },
    ];
    const remoteRoad = {
      id: "remote-regular-road",
      name: "Route distante",
      description: "",
      preset,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [
        { x: 100, y: 100 },
        { x: 150, y: 100 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[remoteRoad, ...roundaboutFragments]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.pointerMove(canvas, {
      pointerId: 125,
      clientX: 220,
      clientY: 103,
    });
    const roundaboutSnap = canvas.querySelector(
      '[data-road-snap-source="road"]',
    );
    expect(roundaboutSnap?.getAttribute("data-road-snap-offset")).toBe("0");
    expect(
      Math.hypot(
        Number(roundaboutSnap?.getAttribute("cx")),
        Number(roundaboutSnap?.getAttribute("cy")),
      ),
    ).toBeCloseTo(radius, 1);
    fireEvent.pointerMove(canvas, {
      pointerId: 125,
      clientX: 200,
      clientY: 120,
    });
    expect(
      canvas
        .querySelector('[data-road-snap-source="road"]')
        ?.getAttribute("data-road-snap-offset"),
    ).toBe("0");
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 128,
      button: 0,
      clientX: 200,
      clientY: 120,
    });
    const roundaboutForm = screen.getByRole("form", {
      name: "Informations de l’axe routier",
    });
    expect(roundaboutForm.textContent).toContain("1 segment");
    fireEvent.change(screen.getByLabelText("Type de voirie de l’axe"), {
      target: { value: "urban-one-way-2" },
    });
    await act(async () => fireEvent.submit(roundaboutForm));
    expect(mockActions.updateRoadAxis).toHaveBeenLastCalledWith(
      "map-1",
      expect.objectContaining({
        preset: expect.objectContaining({
          id: "urban-one-way-2-roundabout",
          lanesBackward: 0,
          name: "Rond-point · 2 voies · sens unique",
        }),
      }),
    );

    cleanup();
    const crossingRoads = [
      {
        id: "junction-horizontal",
        name: "Horizontale",
        description: "",
        preset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: -100, y: 0 },
          { x: 100, y: 0 },
        ],
      },
      {
        id: "junction-vertical",
        name: "Verticale",
        description: "",
        preset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: 0, y: -100 },
          { x: 0, y: 100 },
        ],
      },
    ];
    render(
      <InteractiveMapCanvas
        initialRoadSegments={crossingRoads}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const crossingCanvas = screen.getByLabelText("Carte");
    jest.spyOn(crossingCanvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.pointerMove(crossingCanvas, {
      pointerId: 126,
      clientX: 204,
      clientY: 104,
    });
    const junctionSnap = crossingCanvas.querySelector(
      '[data-road-snap-source="road"]',
    );
    expect(junctionSnap?.getAttribute("cx")).toBe("0");
    expect(junctionSnap?.getAttribute("cy")).toBe("0");
    expect(junctionSnap?.getAttribute("data-road-snap-offset")).toBe("0");
    fireEvent.pointerDown(crossingCanvas, {
      pointerId: 126,
      button: 0,
      clientX: 204,
      clientY: 104,
    });
    fireEvent.pointerUp(crossingCanvas, {
      pointerId: 126,
      clientX: 204,
      clientY: 104,
    });
    fireEvent.pointerMove(crossingCanvas, {
      pointerId: 127,
      clientX: 204,
      clientY: 104,
    });
  });

  it("selects a complete road axis, edits its information and toggles network debug views", async () => {
    const preset = BUILT_IN_ROAD_PRESETS.find(
      (candidate) => candidate.id === "urban-divided-4",
    )!;
    const customPreset = {
      ...BUILT_IN_ROAD_PRESETS.find(
        (candidate) => candidate.id === "urban-one-way-2",
      )!,
      id: "map-custom-road",
      name: "Boulevard personnalisé",
      isCustom: true,
    };
    const roads = [
      {
        id: "axis-a",
        name: "Ancien nom",
        description: "Description",
        preset,
        speed: 0,
        method: "STRAIGHT" as const,
        points: [
          { x: -100, y: 0 },
          { x: 0, y: 0 },
        ],
      },
      {
        id: "axis-b",
        name: "Ancien nom",
        description: "Description",
        preset,
        speed: 0,
        method: "STRAIGHT" as const,
        points: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
      },
      {
        id: "pedestrian",
        name: "Traverse",
        description: "",
        preset: {
          ...preset,
          id: "ped",
          name: "Voie piétonne",
          category: "PEDESTRIAN" as const,
          lanesBackward: 0,
          divided: false,
          medianWidth: 0,
          sidewalkLeft: false,
          sidewalkRight: false,
        },
        speed: 20,
        method: "STRAIGHT" as const,
        points: [
          { x: 50, y: -50 },
          { x: 50, y: 50 },
        ],
      },
    ];
    render(
      <InteractiveMapCanvas
        initialRoadPresets={[customPreset]}
        initialRoadSegments={roads}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    expect(canvas.querySelector('[data-road-crosswalk="true"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 90,
      button: 0,
      clientX: 175,
      clientY: 100,
    });
    const form = screen.getByRole("form", {
      name: "Informations de l’axe routier",
    });
    fireEvent.pointerDown(form);
    fireEvent.wheel(form);
    expect(form.textContent).toContain("2 segments");
    expect(form.textContent).toContain("200 m");
    expect(form.textContent).toContain("Axe routier");
    expect(form.textContent).toContain("Longueur de l’axe");
    expect(canvas.querySelector("[data-road-axis-selection]")).toBeTruthy();
    expect(
      screen.getByLabelText("Limitation de vitesse de l’axe").textContent,
    ).toBe("50");
    const roadTypeSelect = screen.getByLabelText(
      "Type de voirie de l’axe",
    ) as HTMLSelectElement;
    expect(roadTypeSelect.value).toBe("urban-divided-4");
    expect(roadTypeSelect.className).toContain("road-axis-preset-select");
    expect(
      screen.getByRole("option", {
        name: "Personnalisée · Boulevard personnalisé",
      }),
    ).toBeTruthy();
    expect(
      form.querySelector('[data-road-preview="urban-divided-4"]'),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("Ancien nom")).toBeTruthy();
    expect(screen.getByDisplayValue("50")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Boulevard test" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Nouvelle description" },
    });
    fireEvent.change(roadTypeSelect, { target: { value: customPreset.id } });
    expect(
      form.querySelector('[data-road-preview="map-custom-road"]'),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Vitesse/), {
      target: { value: "30" },
    });
    await act(async () => fireEvent.submit(form));
    expect(mockActions.updateRoadAxis).toHaveBeenCalledWith("map-1", {
      segmentIds: ["axis-a", "axis-b"],
      name: "Boulevard test",
      description: "Nouvelle description",
      preset: customPreset,
      speed: 30,
    });
    expect(screen.getByText("Modifications enregistrées.")).toBeTruthy();
    mockActions.updateRoadAxis.mockResolvedValueOnce(false);
    await act(async () => fireEvent.submit(form));
    expect(screen.getByRole("alert").textContent).toContain("Échec");
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les informations routières" }),
    );
    fireEvent.pointerDown(canvas, {
      pointerId: 91,
      button: 0,
      clientX: 250,
      clientY: 75,
    });
    expect(
      screen.getByRole("form", { name: "Informations de l’axe routier" })
        .textContent,
    ).toContain("1 segment");
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les informations routières" }),
    );

    fireEvent.click(screen.getByText("Debug"));
    fireEvent.click(screen.getByRole("button", { name: "Debug piéton" }));
    fireEvent.click(screen.getByRole("button", { name: "Debug routier" }));
    expect(canvas.querySelector('[data-road-debug="pedestrian"]')).toBeTruthy();
    expect(canvas.querySelector('[data-road-debug="vehicle"]')).toBeTruthy();
    expect(
      canvas.querySelector('[data-road-debug="pedestrian-crosswalk"]'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Debug piéton" }));
    fireEvent.click(screen.getByRole("button", { name: "Debug routier" }));
    expect(canvas.querySelector('[data-road-debug="vehicle"]')).toBeNull();
  });

  it("stops a selected road object at an intersection with another road type", () => {
    const verticalPreset = {
      id: "urban-two-way",
      name: "Axe urbain",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const crossingPreset = {
      ...verticalPreset,
      id: "rural-crossing",
      name: "Route rurale",
      category: "RURAL" as const,
      sidewalkLeft: false,
      sidewalkRight: false,
      defaultSpeed: 80,
    };
    const roads = [
      {
        id: "vertical-top",
        name: "Partie nord",
        description: "",
        preset: verticalPreset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: 0, y: -100 },
          { x: 0, y: 0 },
        ],
      },
      {
        id: "vertical-bottom",
        name: "Partie sud",
        description: "",
        preset: verticalPreset,
        speed: 50,
        method: "STRAIGHT" as const,
        points: [
          { x: 0, y: 0 },
          { x: 0, y: 100 },
        ],
      },
      {
        id: "crossing",
        name: "Axe transversal",
        description: "",
        preset: crossingPreset,
        speed: 80,
        method: "STRAIGHT" as const,
        points: [
          { x: -100, y: 0 },
          { x: 100, y: 0 },
        ],
      },
    ];
    render(
      <InteractiveMapCanvas initialRoadSegments={roads} label="Carte">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(canvas, {
      pointerId: 132,
      button: 0,
      clientX: 200,
      clientY: 50,
    });

    expect(
      screen.getByRole("form", { name: "Informations de l’axe routier" })
        .textContent,
    ).toContain("1 segment");
    const selectedRoadIds = [
      ...canvas.querySelectorAll("[data-road-axis-selection] [data-road-id]"),
    ].map((road) => road.getAttribute("data-road-id"));
    expect(selectedRoadIds).toEqual(["vertical-top"]);
  });

  it("deletes the selected road axis from its information panel after confirmation", async () => {
    const preset = {
      id: "urban-one-way-1",
      name: "1 voie",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 0,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 30,
      isCustom: false,
    };
    const road = {
      id: "axis-delete",
      name: "Axe à supprimer",
      description: "",
      preset,
      speed: 30,
      method: "STRAIGHT" as const,
      points: [
        { x: -100, y: 0 },
        { x: 100, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialRoadSegments={[road]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 120,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    const confirm = jest
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Supprimer l’axe" }));
    expect(mockActions.deleteRoadAxis).not.toHaveBeenCalled();
    mockActions.deleteRoadAxis.mockResolvedValueOnce(false);
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Supprimer l’axe" })),
    );
    expect(screen.getByRole("alert").textContent).toContain("Échec");
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Supprimer l’axe" })),
    );
    expect(confirm).toHaveBeenCalledWith(
      "Supprimer définitivement cet axe routier ?",
    );
    expect(mockActions.deleteRoadAxis).toHaveBeenCalledWith("map-1", [
      "axis-delete",
    ]);
    expect(
      screen.queryByRole("form", { name: "Informations de l’axe routier" }),
    ).toBeNull();
  });

  it("keeps sidebar gestures from panning or zooming", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    const sidebar = screen.getByLabelText("Outils cartographiques");
    fireEvent.pointerDown(sidebar, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.wheel(sidebar, { clientX: 20, clientY: 20, deltaY: -100 });
    expect(screen.getByLabelText("Carte").dataset.dragging).toBe("false");
    expect(
      screen.getByLabelText("Coordonnées de la vue").textContent,
    ).toContain("z: 10.00");
  });

  it("creates, previews and categorizes a persistent custom road preset", async () => {
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Créer un preset personnalisé" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Fermer l’éditeur" }));
    expect(
      screen.queryByRole("dialog", { name: "Éditeur de preset routier" }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Créer un preset personnalisé" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Créer un preset personnalisé" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Éditeur de preset routier",
    });
    fireEvent.pointerDown(dialog);
    fireEvent.wheel(dialog);
    fireEvent.change(screen.getByLabelText("Catégorie"), {
      target: { value: "PEDESTRIAN" },
    });
    fireEvent.change(screen.getByLabelText("Catégorie"), {
      target: { value: "URBAN" },
    });
    fireEvent.change(screen.getByLabelText("Catégorie"), {
      target: { value: "RURAL" },
    });
    fireEvent.click(screen.getByLabelText(/Configuration autoroutière/));
    expect(
      (screen.getByLabelText("Trottoir à gauche") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Trottoir à droite") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Piste cyclable à gauche") as HTMLInputElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Piste cyclable à droite") as HTMLInputElement)
        .disabled,
    ).toBe(true);
    expect(
      screen.getByText(
        "Trottoirs et pistes cyclables indisponibles en configuration autoroutière.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Trottoir à gauche").closest("label")?.className,
    ).toContain("opacity-35");
    expect(
      (screen.getByLabelText("Chaussées séparées") as HTMLInputElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Séparation") as HTMLSelectElement).disabled,
    ).toBe(true);
    fireEvent.click(screen.getByLabelText(/Configuration autoroutière/));
    fireEvent.change(screen.getByLabelText("Nom"), {
      target: { value: "Boulevard asymétrique" },
    });
    fireEvent.change(screen.getByLabelText("Voies sens A"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText("Voies sens B"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Vitesse par défaut"), {
      target: { value: "90" },
    });
    fireEvent.click(screen.getByLabelText("Chaussées séparées"));
    fireEvent.click(screen.getByLabelText("Chaussées séparées"));
    fireEvent.change(screen.getByLabelText("Distance entre chaussées (m)"), {
      target: { value: "4.5" },
    });
    fireEvent.change(screen.getByLabelText("Séparation"), {
      target: { value: "GRASS" },
    });
    fireEvent.click(screen.getByLabelText("Trottoir à gauche"));
    fireEvent.click(screen.getByLabelText("Trottoir à droite"));
    fireEvent.click(screen.getByLabelText("Trottoir à droite"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à gauche"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à gauche"));
    fireEvent.click(screen.getByLabelText("Piste cyclable à droite"));
    expect(
      dialog.querySelector('[data-road-preview="custom-preview"]'),
    ).toBeTruthy();
    expect(dialog.textContent).toContain("Largeur totale :");
    expect(dialog.innerHTML).toContain("#10ac84");
    expect(dialog.innerHTML).toContain("#EDE8D0");
    mockActions.createRoadPreset.mockResolvedValueOnce(null);
    await act(async () =>
      fireEvent.submit(
        screen.getByRole("form", { name: "Créer un preset routier" }),
      ),
    );
    expect(screen.getByRole("alert").textContent).toContain(
      "n’a pas pu être enregistré",
    );
    await act(async () =>
      fireEvent.submit(
        screen.getByRole("form", { name: "Créer un preset routier" }),
      ),
    );
    expect(mockActions.createRoadPreset).toHaveBeenLastCalledWith(
      "map-1",
      expect.objectContaining({
        name: "Boulevard asymétrique",
        category: "RURAL",
        lanesForward: 3,
        lanesBackward: 2,
        divided: true,
        medianWidth: 4.5,
        medianType: "GRASS",
        sidewalkLeft: true,
        sidewalkRight: false,
        cycleTrackLeft: false,
        cycleTrackRight: true,
        motorway: false,
        defaultSpeed: 90,
      }),
    );
    expect(
      screen
        .getByRole("button", { name: "Presets customs" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "Boulevard asymétrique" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Voies hors agglomération" }),
    );
    expect(
      screen.getByRole("button", { name: "Boulevard asymétrique" }),
    ).toBeTruthy();
  });

  it("loads and deletes map custom presets in their category and the customs catalogue", async () => {
    const custom = {
      id: "saved-road",
      name: "Rue sauvegardée",
      category: "URBAN" as const,
      lanesForward: 2,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: false,
      cycleTrackLeft: false,
      cycleTrackRight: true,
      motorway: false,
      defaultSpeed: 30,
      isCustom: true,
    };
    const second = { ...custom, id: "saved-road-2", name: "Rue secondaire" };
    render(
      <InteractiveMapCanvas
        initialRoadPresets={[custom, second]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(
      screen.getByRole("button", { name: "Rue sauvegardée" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Presets customs" }));
    expect(
      screen
        .getByRole("button", { name: "Rue sauvegardée" })
        .querySelector('[role="tooltip"]')?.textContent,
    ).toContain("custom");
    fireEvent.click(screen.getByRole("button", { name: "Rue sauvegardée" }));
    jest.spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValue(true);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Supprimer le preset Rue sauvegardée",
      }),
    );
    expect(mockActions.deleteRoadPreset).not.toHaveBeenCalled();
    mockActions.deleteRoadPreset.mockResolvedValueOnce(false);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Supprimer le preset Rue secondaire",
      }),
    );
    await act(async () => Promise.resolve());
    expect(screen.getByRole("button", { name: "Rue secondaire" })).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Supprimer le preset Rue secondaire",
      }),
    );
    await act(async () => Promise.resolve());
    expect(screen.queryByRole("button", { name: "Rue secondaire" })).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Rue sauvegardée" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Supprimer le preset Rue sauvegardée",
      }),
    );
    await act(async () => Promise.resolve());
    expect(
      screen.queryByRole("button", { name: "Rue sauvegardée" }),
    ).toBeNull();
    expect(
      screen.getByText("Preset sélectionné").nextElementSibling?.textContent,
    ).toBe("1 voie · sens unique");
  });

  it("uses the administered default catalogue and falls back across categories", async () => {
    const ruralDefault = {
      ...BUILT_IN_ROAD_PRESETS.find((preset) => preset.category === "RURAL")!,
      id: "admin-rural",
      name: "Route administrée",
    };
    const custom = {
      ...BUILT_IN_ROAD_PRESETS.find((preset) => preset.category === "URBAN")!,
      id: "custom-urban",
      name: "Rue custom",
      isCustom: true,
    };
    render(
      <InteractiveMapCanvas
        initialDefaultRoadPresets={[ruralDefault]}
        initialRoadPresets={[custom]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(
      screen
        .getByRole("button", { name: "Route administrée" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.queryByRole("button", { name: "1 voie · sens unique" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Presets customs" }));
    fireEvent.click(screen.getByRole("button", { name: "Rue custom" }));
    jest.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(
      screen.getByRole("button", { name: "Supprimer le preset Rue custom" }),
    );
    await act(async () => Promise.resolve());
    expect(
      screen.getByText("Preset sélectionné").nextElementSibling?.textContent,
    ).toBe("Route administrée");
  });

  it("cancels animated navigation when the user starts panning", () => {
    jest.spyOn(performance, "now").mockReturnValue(0);
    stubGlobal(
      "requestAnimationFrame",
      jest.fn(() => 42),
    );
    const cancelAnimationFrame = jest.fn();
    stubGlobal("cancelAnimationFrame", cancelAnimationFrame);
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));
    fireEvent.pointerDown(screen.getByLabelText("Carte"), {
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    });
    expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
  });

  it("cancels pending navigation when unmounted", () => {
    jest.spyOn(performance, "now").mockReturnValue(0);
    stubGlobal(
      "requestAnimationFrame",
      jest.fn(() => 7),
    );
    const cancelAnimationFrame = jest.fn();
    stubGlobal("cancelAnimationFrame", cancelAnimationFrame);
    const { unmount } = render(
      <InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>,
    );
    fireEvent.submit(screen.getByLabelText("Naviguer vers des coordonnées"));
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
  });

  it("draws water with adjustable round and square brushes", async () => {
    render(
      <InteractiveMapCanvas
        canEdit
        initialWaterAreas={[]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.change(screen.getByLabelText("Forme de la brosse"), {
      target: { value: "SQUARE" },
    });
    fireEvent.change(screen.getByLabelText("Largeur"), {
      target: { value: "60" },
    });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "60" } });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 220, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 221, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 1 }));
    expect(mockActions.create).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ brushShape: "SQUARE" }),
    );
    expect(screen.queryByText("Étendue d’eau")).toBeNull();
    expect(
      screen.getByLabelText("Objets cartographiques").getAttribute("class"),
    ).toContain("size-full");
  });

  it("clears a stroke rejected by the server", async () => {
    mockActions.create.mockResolvedValueOnce(null);
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 1 }));
    expect(screen.queryByText("Étendue d’eau")).toBeNull();
  });

  it("draws, selects and edits forests below water", async () => {
    const forest = {
      id: "forest",
      name: "Forêt",
      description: "Dense",
      brushShape: "ROUND" as const,
      brushWidth: 30,
      points: [{ x: 0, y: 0 }],
    };
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 10,
      points: [{ x: 100, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[forest]}
        initialWaterAreas={[water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    const objectLayer = screen.getByLabelText("Objets cartographiques");
    const transformedLayers = objectLayer.querySelector('g[transform*="translate("]')!;
    expect(transformedLayers.innerHTML.indexOf("#166534")).toBeLessThan(
      transformedLayers.innerHTML.indexOf("#7dd3fc"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Forêts" }));
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 210, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 210, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 230, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 2 }));
    expect(mockActions.createForest).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ points: expect.any(Array) }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 3, clientX: 200, clientY: 100 });
    expect(screen.getByText("Forêt")).toBeTruthy();
    await act(async () =>
      fireEvent.submit(screen.getByDisplayValue("Forêt").closest("form")!),
    );
    expect(mockActions.updateForest).toHaveBeenCalledWith("forest", {
      name: "Forêt",
      description: "Dense",
    });
  });

  it("draws and edits brown relief between forests and water", async () => {
    const forest = {
      id: "forest",
      name: "Forêt",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 100, y: 0 }],
    };
    const relief = {
      ...forest,
      id: "relief",
      name: "Colline",
      description: "Douce",
      points: [{ x: 0, y: 0 }],
    };
    const water = {
      ...forest,
      id: "water",
      name: "Lac",
      points: [{ x: 200, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[forest]}
        initialReliefAreas={[relief]}
        initialWaterAreas={[water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    const layers = screen
      .getByLabelText("Objets cartographiques")
      .querySelector('g[transform*="translate("]')!.innerHTML;
    expect(layers.indexOf("#166534")).toBeLessThan(layers.indexOf("#a16207"));
    expect(layers.indexOf("#a16207")).toBeLessThan(layers.indexOf("#7dd3fc"));
    fireEvent.click(screen.getByRole("button", { name: "Relief" }));
    fireEvent.pointerMove(canvas, {
      pointerId: 14,
      clientX: 210,
      clientY: 100,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 14,
      clientX: 210,
      clientY: 100,
    });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 14 }));
    expect(mockActions.createRelief).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 15,
      clientX: 200,
      clientY: 100,
    });
    expect(screen.getAllByText("Relief").length).toBeGreaterThan(1);
    expect(
      screen
        .getByLabelText("Objets cartographiques")
        .querySelector('g[transform*="translate("]')
        ?.lastElementChild?.getAttribute("filter"),
    ).toBe("url(#selected-final-outline)");
    await act(async () =>
      fireEvent.submit(screen.getByDisplayValue("Colline").closest("form")!),
    );
    expect(mockActions.updateRelief).toHaveBeenCalledWith("relief", {
      name: "Colline",
      description: "Douce",
    });
  });

  it("uses a relief-only eraser and deletes a relief object", async () => {
    stubGlobal(
      "confirm",
      jest.fn(() => true),
    );
    mockActions.createEraser
      .mockReset()
      .mockResolvedValue({
        id: "relief-eraser",
        scope: "RELIEF",
        brushShape: "ROUND",
        brushWidth: 48,
        points: [{ x: 0, y: 0 }],
        waterAreaIds: [],
        forestAreaIds: [],
        reliefAreaIds: ["relief"],
      });
    const relief = {
      id: "relief",
      name: "Relief",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialReliefAreas={[relief]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Relief" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Gomme" }).at(0)!);
    fireEvent.pointerDown(canvas, {
      pointerId: 16,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 16 }));
    expect(mockActions.createEraser).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({
        scope: "RELIEF",
        reliefAreaIds: ["relief"],
        waterAreaIds: [],
        forestAreaIds: [],
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 17,
      clientX: 200,
      clientY: 100,
    });
    expect(
      screen.queryByRole("button", { name: "Supprimer l’objet" }),
    ).toBeNull();
  });

  it("deletes a complete relief from its information panel", async () => {
    stubGlobal(
      "confirm",
      jest.fn(() => true),
    );
    const relief = {
      id: "relief",
      name: "Relief",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialReliefAreas={[relief]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 18,
      clientX: 200,
      clientY: 100,
    });
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Supprimer l’objet" }),
      ),
    );
    expect(mockActions.deleteAreas).toHaveBeenCalledWith("map-1", {
      waterIds: [],
      forestIds: [],
      reliefIds: ["relief"],
    });
  });

  it("clears a forest stroke rejected by the server", async () => {
    let rejectCreation!: (value: null) => void;
    mockActions.createForest.mockReset().mockReturnValueOnce(
      new Promise((resolve) => {
        rejectCreation = resolve;
      }),
    );
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Forêts" }));
    fireEvent.pointerDown(canvas, { pointerId: 4, clientX: 200, clientY: 100 });
    fireEvent.pointerUp(canvas, { pointerId: 4 });
    await act(async () => {
      rejectCreation(null);
      await Promise.resolve();
    });
    expect(mockActions.createForest).toHaveBeenCalled();
  });

  it("erases every touched layer with the general eraser", async () => {
    mockActions.createEraser.mockClear();
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const forest = { ...water, id: "forest", name: "Forêt" };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[forest]}
        initialWaterAreas={[water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Gomme" }));
    fireEvent.pointerMove(canvas, { pointerId: 5, clientX: 200, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 5, clientX: 200, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 5 }));
    expect(mockActions.createEraser).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ scope: "ALL" }),
    );
    expect(mockActions.deleteAreas).not.toHaveBeenCalled();
  });

  it("hides erased surfaces live and keeps the preview while persistence is pending", async () => {
    let finishErasing!: (value: {
      id: string;
      scope: "ALL";
      brushShape: "ROUND";
      brushWidth: number;
      points: { x: number; y: number }[];
      waterAreaIds: string[];
      forestAreaIds: string[];
      reliefAreaIds: string[];
    }) => void;
    mockActions.createEraser.mockReset().mockReturnValueOnce(
      new Promise((resolve) => {
        finishErasing = resolve;
      }),
    );
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 30,
      points: [
        { x: -50, y: 0 },
        { x: 50, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialWaterAreas={[water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Gomme" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 23,
      clientX: 200,
      clientY: 100,
    });
    expect(document.getElementById("editor-map-eraser-mask-active-eraser")).toBeTruthy();
    expect(
      document
        .querySelector('[data-area-id="water"] [mask]')
        ?.getAttribute("mask"),
    ).toBe("url(#editor-map-eraser-mask-active-eraser)");
    fireEvent.pointerMove(canvas, {
      pointerId: 23,
      clientX: 220,
      clientY: 100,
    });
    expect(
      document
        .getElementById("editor-map-eraser-mask-active-eraser")
        ?.querySelector("polyline"),
    ).toBeTruthy();
    fireEvent.pointerUp(canvas, { pointerId: 23 });
    expect(document.getElementById("editor-map-eraser-mask-active-eraser")).toBeTruthy();
    await act(async () => {
      finishErasing({
        id: "persisted-eraser",
        scope: "ALL",
        brushShape: "ROUND",
        brushWidth: 48,
        points: [
          { x: 0, y: 0 },
          { x: 20, y: 0 },
        ],
        waterAreaIds: ["water"],
        forestAreaIds: [],
        reliefAreaIds: [],
      });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(document.getElementById("editor-map-eraser-mask-active-eraser")).toBeNull();
    expect(
      document.getElementById("editor-map-eraser-mask-persisted-eraser"),
    ).toBeTruthy();
  });

  it("turns both sides of a cut stroke into separate persistent objects", async () => {
    mockActions.createEraser.mockResolvedValueOnce({
      id: "cut",
      scope: "ALL",
      brushShape: "ROUND",
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
      waterAreaIds: ["river"],
      forestAreaIds: [],
      reliefAreaIds: [],
    });
    const river = {
      id: "river",
      name: "Rivière",
      description: "Longue",
      brushShape: "ROUND" as const,
      brushWidth: 10,
      points: [
        { x: -50, y: 0 },
        { x: 50, y: 0 },
      ],
    };
    const distant = { ...river, id: "distant", points: [{ x: 200, y: 0 }] };
    const oldEraser = {
      id: "old",
      scope: "WATER" as const,
      brushShape: "ROUND" as const,
      brushWidth: 5,
      points: [{ x: 300, y: 0 }],
      waterAreaIds: ["distant"],
      forestAreaIds: [],
      reliefAreaIds: [],
    };
    const priorRiverEraser = {
      ...oldEraser,
      id: "old-river",
      points: [{ x: -30, y: 0 }],
      waterAreaIds: ["river"],
    };
    render(
      <InteractiveMapCanvas
        initialEraserStrokes={[oldEraser, priorRiverEraser]}
        initialWaterAreas={[river, distant]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Gomme" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 19,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => {
      fireEvent.pointerUp(canvas, { pointerId: 19 });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockActions.split).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "WATER",
        areaId: "river",
        eraserId: "cut",
        fragments: expect.arrayContaining([
          expect.any(Array),
          expect.any(Array),
        ]),
      }),
    );
    expect(document.querySelector('[data-area-id="river"]')).toBeNull();
    expect(document.querySelector('[data-area-id="river-0"]')).toBeTruthy();
    expect(document.querySelector('[data-area-id="river-1"]')).toBeTruthy();
    expect(document.querySelector('[data-area-id="distant"]')).toBeTruthy();
    expect(
      [...document.querySelectorAll('[data-area-id="river-0"] [mask]')].map(
        (node) => node.getAttribute("mask"),
      ),
    ).toContain("url(#editor-map-eraser-mask-old-river)");
  });

  it("keeps the local object if persistent splitting is rejected", async () => {
    mockActions.split.mockResolvedValueOnce(null);
    mockActions.createEraser.mockResolvedValueOnce({
      id: "cut",
      scope: "WATER",
      brushShape: "ROUND",
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
      waterAreaIds: ["river"],
      forestAreaIds: [],
      reliefAreaIds: [],
    });
    const river = {
      id: "river",
      name: "Rivière",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 10,
      points: [
        { x: -50, y: 0 },
        { x: 50, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialWaterAreas={[river]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Gomme" }).at(0)!);
    fireEvent.pointerDown(canvas, {
      pointerId: 20,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => {
      fireEvent.pointerUp(canvas, { pointerId: 20 });
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(document.querySelector('[data-area-id="river"]')).toBeTruthy();
  });

  it("splits cut forests and reliefs and initializes a missing target list", async () => {
    mockActions.createEraser.mockResolvedValueOnce({
      id: "all-cut",
      scope: "ALL",
      brushShape: "ROUND",
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
      waterAreaIds: [],
      reliefAreaIds: ["relief"],
    });
    const base = {
      name: "Objet",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 10,
      points: [
        { x: -50, y: 0 },
        { x: 50, y: 0 },
      ],
    };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[{ ...base, id: "forest" }]}
        initialReliefAreas={[{ ...base, id: "relief" }]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Gomme" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 21,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => {
      fireEvent.pointerUp(canvas, { pointerId: 21 });
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockActions.split).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "FORESTS", areaId: "forest" }),
    );
    expect(mockActions.split).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "RELIEF", areaId: "relief" }),
    );
  });

  it("renders persisted eraser masks and prevents selection through erased pixels", () => {
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const forest = { ...water, id: "forest", name: "Forêt" };
    const relief = { ...water, id: "relief", name: "Relief" };
    const strokes = [
      {
        id: "legacy",
        scope: "ALL" as const,
        brushShape: "ROUND" as const,
        brushWidth: 4,
        points: [{ x: 100, y: 100 }],
      },
      {
        id: "square",
        scope: "WATER" as const,
        brushShape: "SQUARE" as const,
        brushWidth: 10,
        points: [{ x: 0, y: 0 }],
        waterAreaIds: ["water"],
        forestAreaIds: [],
      },
      {
        id: "round",
        scope: "ALL" as const,
        brushShape: "ROUND" as const,
        brushWidth: 10,
        points: [{ x: 20, y: 0 }],
        waterAreaIds: ["water"],
        forestAreaIds: [],
      },
      {
        id: "forest-dot",
        scope: "FORESTS" as const,
        brushShape: "ROUND" as const,
        brushWidth: 10,
        points: [{ x: 0, y: 0 }],
        waterAreaIds: [],
        forestAreaIds: ["forest"],
      },
      {
        id: "line-round",
        scope: "FORESTS" as const,
        brushShape: "ROUND" as const,
        brushWidth: 10,
        points: [
          { x: 0, y: 20 },
          { x: 10, y: 20 },
        ],
        waterAreaIds: [],
        forestAreaIds: ["forest"],
      },
      {
        id: "line-square",
        scope: "ALL" as const,
        brushShape: "SQUARE" as const,
        brushWidth: 10,
        points: [
          { x: 0, y: 30 },
          { x: 10, y: 30 },
        ],
        waterAreaIds: ["water"],
        forestAreaIds: ["forest"],
      },
    ];
    render(
      <InteractiveMapCanvas
        initialEraserStrokes={strokes}
        initialForestAreas={[forest]}
        initialReliefAreas={[relief]}
        initialWaterAreas={[water]}
        label="Carte"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    expect(
      screen.getByLabelText("Objets cartographiques").querySelectorAll("mask"),
    ).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 10,
      clientX: 200,
      clientY: 100,
    });
    expect(screen.queryByDisplayValue("Lac")).toBeNull();
  });

  it("allows immediate redrawing over a freshly erased area", async () => {
    mockActions.create
      .mockReset()
      .mockResolvedValue({
        id: "new",
        name: "Étendue d'eau",
        description: "",
        brushShape: "ROUND",
        brushWidth: 48,
        points: [{ x: 0, y: 0 }],
      });
    mockActions.createEraser
      .mockReset()
      .mockResolvedValue({
        id: "eraser",
        scope: "ALL",
        brushShape: "ROUND",
        brushWidth: 48,
        points: [{ x: 0, y: 0 }],
        waterAreaIds: ["water"],
        forestAreaIds: [],
      });
    const oldWater = {
      id: "water",
      name: "Ancien lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialWaterAreas={[oldWater]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Gomme" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 11,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => {
      fireEvent.pointerUp(canvas, { pointerId: 11 });
      await Promise.resolve();
    });
    expect(mockActions.createEraser).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ waterAreaIds: ["water"] }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 12,
      clientX: 200,
      clientY: 100,
    });
    await act(async () => {
      fireEvent.pointerUp(canvas, { pointerId: 12 });
      await Promise.resolve();
    });
    const newArea = document.querySelector('[data-area-id="new"]')!;
    expect(newArea.querySelector("[mask]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 13,
      clientX: 200,
      clientY: 100,
    });
    expect(screen.getByDisplayValue("Ancien lac")).toBeTruthy();
  });

  it("turns each tool brush into a type-specific eraser", async () => {
    mockActions.createEraser.mockClear();
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const forest = { ...water, id: "forest", name: "Forêt" };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[forest]}
        initialWaterAreas={[water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Gomme" }).at(0)!);
    fireEvent.pointerDown(canvas, { pointerId: 6, clientX: 200, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 6 }));
    expect(mockActions.createEraser).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ scope: "WATER" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Brosse" }));
    fireEvent.click(screen.getByRole("button", { name: "Forêts" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Gomme" }).at(0)!);
    mockActions.createEraser.mockResolvedValueOnce(null);
    fireEvent.pointerDown(canvas, { pointerId: 7, clientX: 200, clientY: 100 });
    await act(async () => fireEvent.pointerUp(canvas, { pointerId: 7 }));
    expect(mockActions.createEraser).toHaveBeenCalledWith(
      "map-1",
      expect.objectContaining({ scope: "FORESTS" }),
    );
  });

  it("deletes an entire connected object from its information panel", async () => {
    const confirm = jest
      .fn()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(true);
    stubGlobal("confirm", confirm);
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const connected = { ...water, id: "connected", points: [{ x: 9, y: 0 }] };
    render(
      <InteractiveMapCanvas
        initialWaterAreas={[water, connected]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 8, clientX: 200, clientY: 100 });
    fireEvent.click(screen.getByRole("button", { name: "Supprimer l’objet" }));
    expect(screen.getByDisplayValue("Lac")).toBeTruthy();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Supprimer l’objet" }),
      ),
    );
    expect(mockActions.deleteAreas).toHaveBeenCalledWith("map-1", {
      waterIds: ["connected", "water"],
      forestIds: [],
      reliefIds: [],
    });
  });

  it("deletes a forest object from its information panel", async () => {
    stubGlobal(
      "confirm",
      jest.fn(() => true),
    );
    const forest = {
      id: "forest",
      name: "Forêt",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        initialForestAreas={[forest]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 9, clientX: 200, clientY: 100 });
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Supprimer l’objet" }),
      ),
    );
    expect(mockActions.deleteAreas).toHaveBeenCalledWith("map-1", {
      waterIds: [],
      forestIds: ["forest"],
      reliefIds: [],
    });
  });

  it("selects, edits and closes water information", async () => {
    const water = {
      id: "water",
      name: "Lac",
      description: "Calme",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const other = {
      ...water,
      id: "other",
      name: "Rivière",
      points: [{ x: 50, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        canEdit
        initialWaterAreas={[other, water]}
        label="Carte"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    const highlightedArea = document.querySelector(
      '[data-selected="true"]',
    ) as SVGGElement;
    expect(
      highlightedArea.parentElement?.parentElement?.getAttribute("filter"),
    ).toBe("url(#selected-final-outline)");
    expect(highlightedArea.querySelector("circle")?.getAttribute("fill")).toBe(
      "var(--map-water, #7dd3fc)",
    );
    fireEvent.change(screen.getByDisplayValue("Lac"), {
      target: { value: "Mer" },
    });
    await act(async () =>
      fireEvent.submit(screen.getByDisplayValue("Mer").closest("form")!),
    );
    expect(mockActions.update).toHaveBeenCalledWith("water", {
      name: "Mer",
      description: "Calme",
    });
    expect(screen.getByRole("button", { name: "Enregistré" })).toBeTruthy();
    expect(screen.getByText("Modifications enregistrées.")).toBeTruthy();
    fireEvent.change(screen.getByDisplayValue("Calme"), {
      target: { value: "Nouvelle description" },
    });
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Fermer les informations" }),
    );
    expect(screen.queryByDisplayValue("Mer")).toBeNull();
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 0, clientY: 0 });
    expect(document.querySelector('[data-selected="true"]')).toBeNull();
  });

  it("selects and edits connected strokes as one object", async () => {
    mockActions.update.mockClear();
    const first = {
      id: "first",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    const second = { ...first, id: "second", points: [{ x: 9, y: 0 }] };
    render(
      <InteractiveMapCanvas initialWaterAreas={[first, second]} label="Carte">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    expect(document.querySelectorAll('[data-selected="true"]')).toHaveLength(2);
    await act(async () =>
      fireEvent.submit(screen.getByDisplayValue("Lac").closest("form")!),
    );
    expect(mockActions.update).toHaveBeenCalledWith("first", {
      name: "Lac",
      description: "",
    });
    expect(mockActions.update).toHaveBeenCalledWith("second", {
      name: "Lac",
      description: "",
    });
  });

  it("confirms deletion and supports cancellation", async () => {
    const confirm = jest
      .fn()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(true);
    stubGlobal("confirm", confirm);
    render(
      <InteractiveMapCanvas label="Carte" mapId="map-1">
        Contenu
      </InteractiveMapCanvas>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Supprimer tout" }));
    expect(mockActions.deleteAll).not.toHaveBeenCalled();
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Supprimer tout" })),
    );
    expect(mockActions.deleteAll).toHaveBeenCalledWith("map-1");
    mockActions.deleteAll.mockResolvedValueOnce(false);
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Supprimer tout" })),
    );
  });

  it("keeps inspector gestures off the canvas and handles a rejected save", async () => {
    mockActions.update.mockResolvedValueOnce(false);
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas initialWaterAreas={[water]} label="Carte">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    const form = screen.getByDisplayValue("Lac").closest("form")!;
    fireEvent.pointerDown(form);
    fireEvent.wheel(form);
    await act(async () => fireEvent.submit(form));
    expect(screen.getByDisplayValue("Lac")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain(
      "Échec de l’enregistrement",
    );
  });

  it("shows progress while saving and handles an unexpected failure", async () => {
    let rejectSave!: (reason: Error) => void;
    mockActions.update.mockReset().mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rejectSave = reject;
      }),
    );
    const water = {
      id: "water",
      name: "Lac",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas initialWaterAreas={[water]} label="Carte">
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, {
      pointerId: 22,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.submit(screen.getByDisplayValue("Lac").closest("form")!);
    expect(
      (
        screen.getByRole("button", {
          name: "Enregistrement…",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    await act(async () => {
      rejectSave(new Error("network"));
      await Promise.resolve();
    });
    expect(screen.getByRole("alert").textContent).toContain("Réessayez");
  });

  it("ignores canvas presses for future tools", () => {
    render(<InteractiveMapCanvas label="Carte">Contenu</InteractiveMapCanvas>);
    fireEvent.click(screen.getByRole("button", { name: "Relief" }));
    fireEvent.pointerDown(screen.getByLabelText("Carte"), {
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    });
    expect(screen.getByLabelText("Carte").dataset.dragging).toBe("false");
  });

  it("renders read-only water metadata and hides editing tools", () => {
    const water = {
      id: "water",
      name: "Lac",
      description: "Calme",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
    };
    const preset = {
      id: "road",
      name: "Route",
      category: "URBAN" as const,
      lanesForward: 1,
      lanesBackward: 1,
      divided: false,
      medianWidth: 0,
      medianType: "NONE" as const,
      sidewalkLeft: true,
      sidewalkRight: true,
      cycleTrackLeft: false,
      cycleTrackRight: false,
      motorway: false,
      defaultSpeed: 50,
      isCustom: false,
    };
    const road = {
      id: "read-road",
      name: "Rue publique",
      description: "",
      preset,
      speed: 50,
      method: "STRAIGHT" as const,
      points: [
        { x: -20, y: 50 },
        { x: 20, y: 50 },
      ],
    };
    render(
      <InteractiveMapCanvas
        canEdit={false}
        initialRoadSegments={[road]}
        initialWaterAreas={[water]}
        label="Carte"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 200,
      right: 400,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    expect(screen.queryByRole("button", { name: "Supprimer tout" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Navigation" }));
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 200, clientY: 100 });
    expect((screen.getByDisplayValue("Lac") as HTMLInputElement).disabled).toBe(
      true,
    );
    expect(screen.queryByRole("button", { name: "Enregistrer" })).toBeNull();
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 200, clientY: 150 });
    expect(
      (screen.getByDisplayValue("Rue publique") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByLabelText("Type de voirie de l’axe") as HTMLSelectElement)
        .disabled,
    ).toBe(true);
    expect(screen.queryByRole("button", { name: "Enregistrer" })).toBeNull();
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(
      screen.getByRole("toolbar", { name: "Préréglages routiers" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Créer un preset personnalisé" }),
    ).toBeNull();
    fireEvent.pointerDown(canvas, {
      pointerId: 80,
      button: 0,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.pointerDown(canvas, {
      pointerId: 81,
      button: 1,
      clientX: 200,
      clientY: 100,
    });
    fireEvent.click(screen.getByRole("button", { name: "Étendues d’eau" }));
    expect(screen.queryByLabelText("Forme de la brosse")).toBeNull();
  });

  it("forces mobile owners into read-only mode and restores editing above the breakpoint", () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    const water = {
      id: "mobile-water",
      name: "Lac mobile",
      description: "",
      brushShape: "ROUND" as const,
      brushWidth: 20,
      points: [{ x: 0, y: 0 }],
    };
    render(
      <InteractiveMapCanvas
        canEdit
        initialWaterAreas={[water]}
        label="Carte mobile"
        mapId="map-1"
      >
        Contenu
      </InteractiveMapCanvas>,
    );
    const canvas = screen.getByLabelText("Carte mobile");
    jest.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 390,
      height: 700,
      right: 390,
      bottom: 700,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    expect(screen.getByText("Lecture seule sur mobile")).toBeTruthy();
    expect(
      screen
        .getByLabelText("Coordonnées de la vue")
        .closest(".map-coordinate-panel"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Supprimer tout" })).toBeNull();
    expect(screen.queryByLabelText("Outils cartographiques")).toBeNull();
    expect(canvas.dataset.toolMode).toBe("NAVIGATION");
    expect(
      screen.queryByRole("toolbar", { name: "Préréglages routiers" }),
    ).toBeNull();
    fireEvent.pointerDown(canvas, {
      pointerId: 120,
      clientX: 195,
      clientY: 350,
    });
    expect(
      (screen.getByDisplayValue("Lac mobile") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(screen.queryByRole("button", { name: "Enregistrer" })).toBeNull();
    act(() => {
      window.innerWidth = 800;
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.queryByText("Lecture seule sur mobile")).toBeNull();
    expect(screen.getByRole("button", { name: "Supprimer tout" })).toBeTruthy();
    fireEvent.click(
      screen.getByText("Réseaux de transports").closest("summary")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Routier" }));
    expect(canvas.dataset.toolMode).toBe("ROAD");
    act(() => {
      window.innerWidth = 390;
      window.dispatchEvent(new Event("resize"));
    });
    expect(canvas.dataset.toolMode).toBe("NAVIGATION");
    expect(screen.queryByLabelText("Outils cartographiques")).toBeNull();
    expect(
      screen.queryByRole("toolbar", { name: "Préréglages routiers" }),
    ).toBeNull();
  });
});
