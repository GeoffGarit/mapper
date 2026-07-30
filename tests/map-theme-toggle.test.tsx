// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateMapThemeAction: vi.fn(),
}));

vi.mock("@/app/actions/maps", () => ({
  updateMapThemeAction: mocks.updateMapThemeAction,
}));

import { MapThemeToggle } from "@/components/map-theme-toggle";

describe("MapThemeToggle", () => {
  beforeEach(() => {
    mocks.updateMapThemeAction.mockResolvedValue(true);
  });

  afterEach(cleanup);

  it("changes the canvas theme locally for a reader", () => {
    render(
      <>
        <MapThemeToggle initialTheme="LIGHT" mapId="map-1" />
        <div data-map-theme="LIGHT" id="map-theme-map-1" />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Passer la carte en thème sombre" }));
    expect(document.getElementById("map-theme-map-1")?.dataset.mapTheme).toBe("DARK");
    expect(screen.getByRole("button", { name: "Passer la carte en thème clair" })).toBeTruthy();
    expect(mocks.updateMapThemeAction).not.toHaveBeenCalled();
  });

  it("works even when the map scope is no longer mounted", () => {
    render(<MapThemeToggle initialTheme="DARK" mapId="missing" />);
    fireEvent.click(screen.getByRole("button", { name: "Passer la carte en thème clair" }));
    expect(screen.getByRole("button", { name: "Passer la carte en thème sombre" })).toBeTruthy();
  });

  it("persists an editor preference", async () => {
    render(
      <>
        <MapThemeToggle canPersist initialTheme="LIGHT" mapId="map-1" />
        <div data-map-theme="LIGHT" id="map-theme-map-1" />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Passer la carte en thème sombre" }));
    await waitFor(() => expect(mocks.updateMapThemeAction).toHaveBeenCalledWith("map-1", "DARK"));
    expect(document.getElementById("map-theme-map-1")?.dataset.mapTheme).toBe("DARK");
  });

  it("restores the previous theme when persistence is rejected", async () => {
    mocks.updateMapThemeAction.mockResolvedValueOnce(false);
    render(
      <>
        <MapThemeToggle canPersist initialTheme="DARK" mapId="map-1" />
        <div data-map-theme="DARK" id="map-theme-map-1" />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Passer la carte en thème clair" }));
    await waitFor(() => {
      expect(document.getElementById("map-theme-map-1")?.dataset.mapTheme).toBe("DARK");
    });
    expect(screen.getByRole("button", { name: "Passer la carte en thème clair" })).toBeTruthy();
  });
});
