/** @jest-environment ./tests/jest.environment.cjs */
/// <reference types="jest" />

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

const mockUpdateThemeAction = jest.fn(async () => ({ ok: true }));
jest.mock("@/app/actions/theme", () => ({
  updateThemeAction: mockDeferred(() => mockUpdateThemeAction),
}));

import { ThemeToggle } from "@/components/theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "light";
    stubGlobal(
      "matchMedia",
      jest.fn(() => ({ matches: true })),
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
    expect(mockUpdateThemeAction).not.toHaveBeenCalled();
  });

  it("persists a logged-in user preference", async () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle initialTheme="DARK" persist />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Changer de thème" }));
    });

    expect(localStorage.getItem("mapper-theme")).toBe("LIGHT");
    expect(mockUpdateThemeAction).toHaveBeenCalledWith("LIGHT");
  });

  it("uses the browser view transition when available", () => {
    const startViewTransition = jest.fn((callback: () => void) => callback());
    Object.assign(document, { startViewTransition });
    render(<ThemeToggle initialTheme="LIGHT" />);

    fireEvent.click(screen.getByRole("button", { name: "Changer de thème" }));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.theme).toBe("dark");
    Reflect.deleteProperty(document, "startViewTransition");
  });
});
