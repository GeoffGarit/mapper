// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const updateThemeAction = vi.hoisted(() => vi.fn(async () => ({ ok: true })));
vi.mock("@/app/actions/theme", () => ({ updateThemeAction }));

import { ThemeToggle } from "@/components/theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "light";
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
  });

  afterEach(cleanup);

  it("uses the operating-system preference by default", () => {
    render(<ThemeToggle initialTheme="SYSTEM" />);
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("restores a stored guest preference", () => {
    localStorage.setItem("mapper-theme", "LIGHT");
    render(<ThemeToggle initialTheme="SYSTEM" />);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("prioritizes the authenticated user preference", () => {
    localStorage.setItem("mapper-theme", "LIGHT");
    render(<ThemeToggle initialTheme="DARK" />);
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("toggles locally for a guest", () => {
    render(<ThemeToggle initialTheme="LIGHT" />);
    fireEvent.click(screen.getByRole("button", { name: "Changer de thème" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("mapper-theme")).toBe("DARK");
    expect(updateThemeAction).not.toHaveBeenCalled();
  });

  it("persists a logged-in user preference", async () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle initialTheme="DARK" persist />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Changer de thème" }));
    });

    expect(localStorage.getItem("mapper-theme")).toBe("LIGHT");
    expect(updateThemeAction).toHaveBeenCalledWith("LIGHT");
  });

  it("uses the browser view transition when available", () => {
    const startViewTransition = vi.fn((callback: () => void) => callback());
    Object.assign(document, { startViewTransition });
    render(<ThemeToggle initialTheme="LIGHT" />);

    fireEvent.click(screen.getByRole("button", { name: "Changer de thème" }));

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(document.documentElement.dataset.theme).toBe("dark");
    Reflect.deleteProperty(document, "startViewTransition");
  });
});
