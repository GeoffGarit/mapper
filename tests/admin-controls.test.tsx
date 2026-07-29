// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ state: { error: null as string | null, success: null as string | null }, pending: false }));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useActionState: () => [mocks.state, vi.fn(), mocks.pending] };
});
vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return { ...actual, useFormStatus: () => ({ pending: mocks.pending }) };
});
vi.mock("@/app/actions/admin", () => ({ updateAdminUserAction: vi.fn(), deleteAdminUserAction: vi.fn(), updateAdminMapVisibilityAction: vi.fn(), deleteAdminMapAction: vi.fn() }));

import { AdminMapCard } from "@/components/admin-map-card";
import { AdminUserCard } from "@/components/admin-user-card";

const user = { id: "user-1", email: "alice@example.com", username: "alice", admin: false, createdAt: "2 juil. 2026", mapCount: 2, sessionCount: 1, current: false };
const map = { id: "map-1", name: "Eldoria", description: "Ancien monde", visibility: "PUBLIC" as const, creatorUsername: "alice", creatorEmail: "alice@example.com", updatedAt: "3 juil. 2026", invitationCount: 2 };

describe("admin controls", () => {
  beforeEach(() => {
    mocks.state.error = null;
    mocks.state.success = null;
    mocks.pending = false;
    vi.stubGlobal("confirm", vi.fn(() => true));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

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
    vi.mocked(confirm).mockReturnValue(false);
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
    vi.mocked(confirm).mockReturnValue(false);
    render(<AdminMapCard map={{ ...map, invitationCount: 0 }} />);
    expect(screen.getByText(/0 invitations/)).toBeTruthy();
    const form = screen.getByRole("button", { name: "Supprimer la carte" }).closest("form")!;
    const event = new Event("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
