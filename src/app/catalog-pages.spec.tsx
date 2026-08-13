/// <reference types="jest" />
import { renderToStaticMarkup } from "react-dom/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  getCurrentUser: jest.fn(),
  getMapAccess: jest.fn(),
  listDefaultRoadPresets: jest.fn(),
  listMapThemes: jest.fn(),
  listPublicMaps: jest.fn(),
  notFound: jest.fn(() => { throw new Error("NOT_FOUND"); }),
});

jest.mock("next/navigation", () => ({ notFound: mockDeferred(() => mocks.notFound) }));
jest.mock("@/lib/auth", () => ({ getCurrentUser: mockDeferred(() => mocks.getCurrentUser) }));
jest.mock("@/lib/default-road-presets", () => ({ listDefaultRoadPresets: mockDeferred(() => mocks.listDefaultRoadPresets) }));
jest.mock("@/lib/map-themes", () => ({ listMapThemes: mockDeferred(() => mocks.listMapThemes) }));
jest.mock("@/lib/maps", () => ({
  ...jest.requireActual<typeof import("@/lib/maps")>("@/lib/maps"),
  getMapAccess: mockDeferred(() => mocks.getMapAccess),
  listPublicMaps: mockDeferred(() => mocks.listPublicMaps),
}));

import LibraryPage from "@/app/library/page";
import MapPage from "@/app/maps/[mapId]/page";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

const map = {
  id: "map-1",
  name: "Eldoria",
  description: "Un ancien monde",
  visibility: "PRIVATE",
  creatorId: "owner-1",
  creator: { id: "owner-1", username: "alice" },
  invitations: [],
};
const defaultRoadPreset = { id: "global-road", name: "Rue globale", category: "URBAN", lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 30, isCustom: false };

describe("public library and map page", () => {
  beforeEach(() => {
    mocks.getCurrentUser.mockResolvedValue(null);
    mocks.listPublicMaps.mockResolvedValue([]);
    mocks.listDefaultRoadPresets.mockResolvedValue([defaultRoadPreset]);
    mocks.listMapThemes.mockResolvedValue(BUILT_IN_MAP_THEMES.map((theme) => ({ ...theme, builtIn: true })));
    mocks.getMapAccess.mockResolvedValue(null);
  });

  it("renders an empty public library", async () => {
    const markup = renderToStaticMarkup(await LibraryPage());
    expect(markup).toContain("Bibliothèque publique");
    expect(markup).toContain("Aucune carte publique");
  });

  it("renders public maps and fallback descriptions", async () => {
    mocks.listPublicMaps.mockResolvedValue([
      { ...map, visibility: "PUBLIC", creator: { username: "alice" } },
      { ...map, id: "map-2", name: "Sans texte", description: "", visibility: "PUBLIC", creator: { username: "bob" } },
    ]);
    const markup = renderToStaticMarkup(await LibraryPage());
    expect(markup).toContain("Eldoria");
    expect(markup).toContain("Aucune description.");
    expect(markup).toContain("Par @bob");
  });

  it("returns not found for missing and forbidden maps", async () => {
    await expect(MapPage({ params: Promise.resolve({ mapId: "missing" }) })).rejects.toThrow("NOT_FOUND");
    mocks.getMapAccess.mockResolvedValue({ canRead: false });
    await expect(MapPage({ params: Promise.resolve({ mapId: "private" }) })).rejects.toThrow("NOT_FOUND");
  });

  it("renders a public map for an anonymous reader", async () => {
    mocks.getMapAccess.mockResolvedValue({
      map: { ...map, description: "", visibility: "PUBLIC" },
      canRead: true,
      canEdit: false,
      isOwner: false,
    });
    const markup = renderToStaticMarkup(await MapPage({ params: Promise.resolve({ mapId: "map-1" }) }));
    expect(markup).toContain("Publique");
    expect(markup).toContain("Lecture seule");
    expect(markup).toContain("Cette carte n’a pas encore de description.");
    expect(markup).toContain("Retour à la bibliothèque");
    expect(markup.indexOf('aria-label="Navigation"')).toBeLessThan(markup.indexOf("Choisir le thème de la carte"));
    expect(mocks.listDefaultRoadPresets).toHaveBeenCalled();
  });

  it("renders owner controls for a private editable map", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "owner-1", theme: "DARK" });
    const roadPreset = { id: "road", name: "Rue custom", category: "URBAN", lanesForward: 1, lanesBackward: 1, divided: false, medianWidth: 0, medianType: "NONE", sidewalkLeft: true, sidewalkRight: true, cycleTrackLeft: false, cycleTrackRight: false, motorway: false, defaultSpeed: 30, isCustom: true };
    mocks.getMapAccess.mockResolvedValue({ map: { ...map, waterAreas: [{ id: "w", name: "Lac", description: "", brushShape: "ROUND", brushWidth: 20, points: [{ x: 0, y: 0 }] }], forestAreas: [{ id: "f", name: "Forêt", description: "", brushShape: "ROUND", brushWidth: 30, points: [{ x: 10, y: 0 }] }], reliefAreas: [{ id: "r", name: "Relief", description: "", brushShape: "ROUND", brushWidth: 25, points: [{ x: 20, y: 0 }] }], eraserStrokes: [{ id: "e", scope: "ALL", brushShape: "ROUND", brushWidth: 10, points: [{ x: 0, y: 0 }], waterAreaIds: ["w"], forestAreaIds: ["f"], reliefAreaIds: ["r"] }], roadPresets: [{ preset: roadPreset }], roadSegments: [{ id: "segment", name: "Axe routier", description: "", preset: roadPreset, speed: 30, method: "STRAIGHT", points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] }] }, canRead: true, canEdit: true, isOwner: true, mapThemeId: "mapper-dark" });
    const markup = renderToStaticMarkup(await MapPage({ params: Promise.resolve({ mapId: "map-1" }) }));
    expect(markup).toContain("Privée");
    expect(markup).toContain("Édition autorisée");
    expect(markup).toContain("Inviter un utilisateur");
    expect(markup).toContain("Retour à mon espace");
    expect(markup).toContain("data-road-id=\"segment\"");
  });

  it("renders a private map read-only for an administrator", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "admin-1", admin: true, theme: "DARK" });
    mocks.getMapAccess.mockResolvedValue({ map, canRead: true, canEdit: false, isOwner: false });
    const markup = renderToStaticMarkup(await MapPage({ params: Promise.resolve({ mapId: "map-1" }) }));
    expect(mocks.getMapAccess).toHaveBeenCalledWith("map-1", "admin-1", true);
    expect(markup).toContain("Retour à l’administration");
    expect(markup).toContain('href="/admin"');
    expect(markup).toContain("Lecture seule");
  });

  it("uses a map default theme and falls back from an unavailable theme", async () => {
    mocks.getMapAccess.mockResolvedValue({ map: { ...map, defaultThemeId: "navigator-light" }, canRead: true, canEdit: false, isOwner: false });
    expect(renderToStaticMarkup(await MapPage({ params: Promise.resolve({ mapId: "map-1" }) }))).toContain('data-map-theme="navigator-light"');
    mocks.getMapAccess.mockResolvedValue({ map: { ...map, defaultThemeId: "deleted-theme" }, canRead: true, canEdit: false, isOwner: false });
    expect(renderToStaticMarkup(await MapPage({ params: Promise.resolve({ mapId: "map-1" }) }))).toContain('data-map-theme="mapper-light"');
  });
});
