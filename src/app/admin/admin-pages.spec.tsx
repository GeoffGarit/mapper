/// <reference types="jest" />
import { renderToStaticMarkup } from "react-dom/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({ requireAdmin: jest.fn(), listUsers: jest.fn(), listMaps: jest.fn(), listRoadPresets: jest.fn(), listMapThemes: jest.fn() });
jest.mock("@/lib/auth", () => ({ requireAdmin: mockDeferred(() => mocks.requireAdmin) }));
jest.mock("@/lib/admin", () => ({ listAdminUsers: mockDeferred(() => mocks.listUsers), listAdminMaps: mockDeferred(() => mocks.listMaps) }));
jest.mock("@/lib/default-road-presets", () => ({ listDefaultRoadPresets: mockDeferred(() => mocks.listRoadPresets) }));
jest.mock("@/lib/map-themes", () => ({ listMapThemes: mockDeferred(() => mocks.listMapThemes) }));
jest.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => <span>Thème</span> }));
jest.mock("@/components/admin-user-card", () => ({ AdminUserCard: ({ user }: { user: { username: string; current: boolean } }) => <span data-current={user.current}>{user.username}</span> }));
jest.mock("@/components/admin-map-card", () => ({ AdminMapCard: ({ map }: { map: { name: string; visibility: string } }) => <span data-visibility={map.visibility}>{map.name}</span> }));
jest.mock("@/components/admin-road-preset-manager", () => ({ AdminRoadPresetManager: ({ initialPresets }: { initialPresets: { name: string }[] }) => <span data-road-presets={initialPresets.length}>{initialPresets[0]?.name}</span> }));
jest.mock("@/components/admin-map-theme-manager", () => ({ AdminMapThemeManager: ({ initialThemes }: { initialThemes: { name: string }[] }) => <span data-map-themes={initialThemes.length}>{initialThemes[0]?.name}</span> }));

import AdminLayout from "@/app/admin/layout";
import AdminPage from "@/app/admin/page";
import AdminMapsPage from "@/app/admin/maps/page";
import AdminRoadPresetsPage from "@/app/admin/road-presets/page";
import AdminUsersPage from "@/app/admin/users/page";
import AdminMapThemesPage from "@/app/admin/map-themes/page";

describe("admin pages", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", username: "root", theme: "DARK" });
    mocks.listUsers.mockResolvedValue([]);
    mocks.listMaps.mockResolvedValue([]);
    mocks.listRoadPresets.mockResolvedValue([]);
    mocks.listMapThemes.mockResolvedValue([]);
  });

  it("renders a shared administration shell and navigation", async () => {
    const markup = renderToStaticMarkup(await AdminLayout({ children: <span>Contenu de page</span> }));
    expect(markup).toContain("Administration · @root");
    expect(markup).toContain("Contenu de page");
    expect(markup).toContain('aria-label="Navigation administration"');
    expect(markup).toContain('href="/admin/users"');
    expect(markup).toContain('href="/admin/maps"');
    expect(markup).toContain('href="/admin/road-presets"');
    expect(markup).toContain('href="/admin/map-themes"');
    expect(markup).toContain("Retour à mon espace");
  });

  it("keeps the dashboard neutral and links to one page per object type", () => {
    const markup = renderToStaticMarkup(<AdminPage />);
    expect(markup).toContain("Tableau de bord");
    expect(markup).toContain("Sélectionnez le type d’objet");
    expect(markup).toContain("Utilisateurs");
    expect(markup).toContain("Cartes");
    expect(markup).toContain("Presets routiers");
    expect(markup).toContain("Thèmes de carte");
    expect(markup).not.toContain("Utilisateurs enregistrés");
    expect(markup).not.toContain("Cartes de la plateforme");
    expect(mocks.listUsers).not.toHaveBeenCalled();
    expect(mocks.listMaps).not.toHaveBeenCalled();
    expect(mocks.listRoadPresets).not.toHaveBeenCalled();
    expect(mocks.listMapThemes).not.toHaveBeenCalled();
  });

  it("lists users on their dedicated page", async () => {
    mocks.listUsers.mockResolvedValue([
      { id: "admin-1", email: "root@example.com", username: "root", admin: true, createdAt: new Date("2026-07-01"), _count: { createdMaps: 1, sessions: 1 } },
      { id: "user-1", email: "alice@example.com", username: "alice", admin: false, createdAt: new Date("2026-07-02"), _count: { createdMaps: 2, sessions: 0 } },
    ]);
    const markup = renderToStaticMarkup(await AdminUsersPage());
    expect(markup).toContain("Utilisateurs enregistrés");
    expect(markup).toContain('data-current="true"');
    expect(markup).toContain('data-current="false"');
    expect(markup).not.toContain("Aucun utilisateur enregistré.");
  });

  it("renders the empty users state", async () => {
    expect(renderToStaticMarkup(await AdminUsersPage())).toContain("Aucun utilisateur enregistré.");
  });

  it("lists maps on their dedicated page", async () => {
    mocks.listMaps.mockResolvedValue([
      { id: "map-1", name: "Eldoria", description: "Monde", visibility: "PUBLIC", updatedAt: new Date("2026-07-03"), creator: { username: "alice", email: "alice@example.com" }, _count: { invitations: 2 } },
    ]);
    const markup = renderToStaticMarkup(await AdminMapsPage());
    expect(markup).toContain("Cartes de la plateforme");
    expect(markup).toContain("Eldoria");
    expect(markup).not.toContain("Aucune carte à administrer.");
  });

  it("renders the empty maps state", async () => {
    expect(renderToStaticMarkup(await AdminMapsPage())).toContain("Aucune carte à administrer.");
  });

  it("loads road presets on their dedicated page", async () => {
    mocks.listRoadPresets.mockResolvedValue([{ name: "Rue globale" }]);
    const markup = renderToStaticMarkup(await AdminRoadPresetsPage());
    expect(markup).toContain('data-road-presets="1"');
    expect(markup).toContain("Rue globale");
  });

  it("loads map themes on their dedicated page", async () => {
    mocks.listMapThemes.mockResolvedValue([{ name: "Mapper clair" }]);
    const markup = renderToStaticMarkup(await AdminMapThemesPage());
    expect(markup).toContain('data-map-themes="1"');
    expect(markup).toContain("Mapper clair");
  });
});
