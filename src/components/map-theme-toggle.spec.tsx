/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  updateMapThemeAction: jest.fn(),
});

jest.mock("@/app/actions/maps", () => ({
  updateMapThemeAction: mockDeferred(() => mocks.updateMapThemeAction),
}));

import { MapThemeToggle } from "@/components/map-theme-toggle";
import { BUILT_IN_MAP_THEMES } from "@mapper/map-renderer";

const [lightTheme, darkTheme, interstateTheme] = BUILT_IN_MAP_THEMES;
const navigatorTheme = BUILT_IN_MAP_THEMES[8];
const legacyTheme = { ...lightTheme, id: "legacy-light", name: "Legacy clair", topography: undefined };
const themes = [lightTheme, darkTheme, interstateTheme, navigatorTheme, legacyTheme];

describe("MapThemeToggle", () => {
  beforeEach(() => {
    mocks.updateMapThemeAction.mockResolvedValue(true);
  });

  afterEach(cleanup);

  function choose(name: string) {
    fireEvent.click(screen.getByRole("button", { name: "Choisir le thème de la carte" }));
    fireEvent.click(screen.getByRole("option", { name: new RegExp(name) }));
  }

  it("changes the complete canvas theme locally for a reader", () => {
    render(
      <>
        <MapThemeToggle initialTheme={lightTheme} mapId="map-1" themes={themes} />
        <div data-map-theme="mapper-light" id="map-theme-map-1" />
      </>,
    );

    choose("Mapper sombre");
    const scope = document.getElementById("map-theme-map-1")!;
    expect(scope.dataset.mapTheme).toBe("mapper-dark");
    expect(scope.dataset.mapThemeMode).toBe("DARK");
    expect(scope.style.getPropertyValue("--map-road-surface")).toBe(darkTheme.roads.surface);
    expect(scope.style.getPropertyValue("--canvas")).toBe("");
    expect(mocks.updateMapThemeAction).not.toHaveBeenCalled();
  });

  it("toggles the catalogue and works without a mounted map scope", () => {
    render(<MapThemeToggle initialTheme={darkTheme} mapId="missing" themes={themes} />);
    const selector = screen.getByRole("button", { name: "Choisir le thème de la carte" });
    fireEvent.click(selector);
    expect(selector.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(selector);
    expect(selector.getAttribute("aria-expanded")).toBe("false");
    choose("Mapper clair");
  });

  it("persists an editor preference", async () => {
    render(
      <>
        <MapThemeToggle canPersist initialTheme={lightTheme} mapId="map-1" themes={themes} />
        <div data-map-theme="mapper-light" id="map-theme-map-1" />
      </>,
    );

    choose("Interstate clair");
    await waitFor(() => expect(mocks.updateMapThemeAction).toHaveBeenCalledWith("map-1", "interstate-light"));
    const scope = document.getElementById("map-theme-map-1")!;
    expect(scope.dataset.mapTheme).toBe("interstate-light");
    expect(scope.style.getPropertyValue("--map-canvas")).toBe(interstateTheme.canvas.canvas);
    expect(scope.style.getPropertyValue("--canvas")).toBe("");
    expect(scope.style.getPropertyValue("--map-forest")).toBe(interstateTheme.topography?.forest);
  });

  it("restores the previous theme when persistence is rejected", async () => {
    mocks.updateMapThemeAction.mockResolvedValueOnce(false);
    render(
      <>
        <MapThemeToggle canPersist initialTheme={darkTheme} mapId="map-1" themes={themes} />
        <div data-map-theme="mapper-dark" id="map-theme-map-1" />
      </>,
    );

    choose("Mapper clair");
    await waitFor(() => {
      expect(document.getElementById("map-theme-map-1")?.dataset.mapTheme).toBe("mapper-dark");
    });
    expect(document.getElementById("map-theme-map-1")?.dataset.mapThemeMode).toBe("DARK");
  });
});
