// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { InteractiveMapCanvas } from "@/components/interactive-map-canvas";
import { MapGridToggle } from "@/components/map-grid-toggle";

describe("MapGridToggle", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(cleanup);

  it("shows the grid by default and persists its deactivation", () => {
    render(
      <>
        <MapGridToggle />
        <InteractiveMapCanvas label="Canevas">Contenu</InteractiveMapCanvas>
      </>,
    );
    const canvas = screen.getByLabelText("Canevas");
    const rendererTheme = canvas.querySelector<HTMLElement>("[data-map-renderer-theme]")!;
    expect(canvas.dataset.gridVisible).toBe("true");
    expect(rendererTheme.style.backgroundPosition).toBe(
      "calc(50% + 16px) calc(50% + 16px)",
    );

    fireEvent.click(screen.getByRole("button", { name: "Masquer la grille" }));

    expect(screen.getByLabelText("Canevas").dataset.gridVisible).toBe("false");
    expect(localStorage.getItem("mapper-map-grid-visible")).toBe("false");
    expect(
      screen.getByRole("button", { name: "Afficher la grille" }),
    ).toBeTruthy();
  });

  it("restores a hidden grid and can show it again", () => {
    localStorage.setItem("mapper-map-grid-visible", "false");
    render(
      <>
        <MapGridToggle />
        <InteractiveMapCanvas label="Canevas">Contenu</InteractiveMapCanvas>
      </>,
    );
    expect(screen.getByLabelText("Canevas").dataset.gridVisible).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Afficher la grille" }));

    expect(screen.getByLabelText("Canevas").dataset.gridVisible).toBe("true");
    expect(localStorage.getItem("mapper-map-grid-visible")).toBe("true");
  });
});
