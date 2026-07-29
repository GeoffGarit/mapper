import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), listUsers: vi.fn(), listMaps: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/admin", () => ({ listAdminUsers: mocks.listUsers, listAdminMaps: mocks.listMaps }));
vi.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => <span>Thème</span> }));
vi.mock("@/components/admin-user-card", () => ({ AdminUserCard: ({ user }: { user: { username: string; current: boolean } }) => <span data-current={user.current}>{user.username}</span> }));
vi.mock("@/components/admin-map-card", () => ({ AdminMapCard: ({ map }: { map: { name: string; visibility: string } }) => <span data-visibility={map.visibility}>{map.name}</span> }));

import AdminPage from "@/app/admin/page";

describe("admin page", () => {
  it("lists accounts and maps for an administrator", async () => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", username: "root", theme: "DARK" });
    mocks.listUsers.mockResolvedValue([
      { id: "admin-1", email: "root@example.com", username: "root", admin: true, createdAt: new Date("2026-07-01"), _count: { createdMaps: 1, sessions: 1 } },
      { id: "user-1", email: "alice@example.com", username: "alice", admin: false, createdAt: new Date("2026-07-02"), _count: { createdMaps: 2, sessions: 0 } },
    ]);
    mocks.listMaps.mockResolvedValue([
      { id: "map-1", name: "Eldoria", description: "Monde", visibility: "PUBLIC", updatedAt: new Date("2026-07-03"), creator: { username: "alice", email: "alice@example.com" }, _count: { invitations: 2 } },
    ]);
    const markup = renderToStaticMarkup(await AdminPage());
    expect(markup).toContain("Administration · @root");
    expect(markup).toContain("Utilisateurs enregistrés");
    expect(markup).toContain("Cartes de la plateforme");
    expect(markup).toContain('data-current="true"');
    expect(markup).toContain('data-current="false"');
    expect(markup).toContain("Eldoria");
    expect(markup).toContain("Retour à mon espace");
  });
});
