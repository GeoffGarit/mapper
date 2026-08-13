/// <reference types="jest" />
import { renderToStaticMarkup } from "react-dom/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mocks: any = ({
  getCurrentUser: jest.fn(),
  listUserMaps: jest.fn(),
  redirect: jest.fn(),
  requireUser: jest.fn(),
});

jest.mock("next/navigation", () => ({ redirect: mockDeferred(() => mocks.redirect) }));
jest.mock("@/lib/auth", () => ({
  getCurrentUser: mockDeferred(() => mocks.getCurrentUser),
  requireUser: mockDeferred(() => mocks.requireUser),
}));
jest.mock("@/lib/maps", () => ({
  ...jest.requireActual<typeof import("@/lib/maps")>("@/lib/maps"),
  listUserMaps: mockDeferred(() => mocks.listUserMaps),
}));

import RootLayout, { metadata } from "@/app/layout";
import Home from "@/app/page";
import WorkspacePage from "@/app/workspace/page";

describe("application shell", () => {
  beforeEach(() => {
    mocks.getCurrentUser.mockResolvedValue(null);
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      email: "alice@example.com",
      username: "alice",
      admin: false,
      theme: "DARK",
    });
    mocks.listUserMaps.mockResolvedValue([]);
  });

  it("defines metadata, initializes the theme and renders children", () => {
    const markup = renderToStaticMarkup(
      <RootLayout>
        <span>Contenu de test</span>
      </RootLayout>,
    );

    expect(metadata).toEqual({
      title: "Mapper",
      description: "Un espace de cartographie fictive sans limites.",
    });
    expect(markup).toContain('<html lang="fr">');
    expect(markup).toContain("Contenu de test");
  });

  it("renders the authentication screen for a visitor", async () => {
    const markup = renderToStaticMarkup(await Home());

    expect(markup).toContain("Dessinez des mondes sans limites");
    expect(markup).toContain("Connexion");
    expect(markup).toContain("Inscription");
    expect(markup).toContain("Parcourir la bibliothèque publique");
    expect(markup).not.toContain("Espace privé");
  });

  it("redirects an authenticated visitor to their workspace", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "user-1" });

    await Home();

    expect(mocks.redirect).toHaveBeenCalledWith("/workspace");
  });

  it("renders the protected personal workspace", async () => {
    const markup = renderToStaticMarkup(await WorkspacePage());

    expect(markup).toContain("Catalogue de @alice");
    expect(markup).toContain("Votre catalogue est vide.");
    expect(markup).toContain("Déconnexion");
    expect(markup).not.toContain("Administration");
  });

  it("links administrators to their reserved space", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "user-1",
      email: "admin@example.com",
      username: "admin",
      admin: true,
      theme: "SYSTEM",
    });
    const markup = renderToStaticMarkup(await WorkspacePage());
    expect(markup).toContain("Administration");
    expect(markup).toContain('href="/admin"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
  });

  it("renders owned and shared maps with their permissions", async () => {
    mocks.listUserMaps.mockResolvedValue([
      {
        id: "owned",
        name: "Monde privé",
        description: "",
        visibility: "PRIVATE",
        creatorId: "user-1",
        creator: { id: "user-1", username: "alice" },
        invitations: [],
      },
      {
        id: "edited",
        name: "Monde public",
        description: "Une carte partagée",
        visibility: "PUBLIC",
        creatorId: "user-2",
        creator: { id: "user-2", username: "bob" },
        invitations: [{ role: "EDITOR" }],
      },
      {
        id: "viewed",
        name: "Monde lu",
        description: "Lecture seule",
        visibility: "PRIVATE",
        creatorId: "user-3",
        creator: { id: "user-3", username: "chloe" },
        invitations: [{ role: "VIEWER" }],
      },
    ]);

    const markup = renderToStaticMarkup(await WorkspacePage());

    expect(markup).toContain("3 cartes");
    expect(markup).toContain("Aucune description.");
    expect(markup).toContain("Éditeur");
    expect(markup).toContain("Lecteur");
    expect(markup).toContain("Partagée par @bob");
  });

  it("uses the singular map count", async () => {
    mocks.listUserMaps.mockResolvedValue([
      {
        id: "owned",
        name: "Unique",
        description: "Carte",
        visibility: "PUBLIC",
        creatorId: "user-1",
        creator: { id: "user-1", username: "alice" },
        invitations: [],
      },
    ]);
    expect(renderToStaticMarkup(await WorkspacePage())).toContain("1 carte");
  });

  it("opens the editor for an owned map selected from the catalogue", async () => {
    mocks.listUserMaps.mockResolvedValue([
      {
        id: "owned",
        name: "À modifier",
        description: "Texte",
        visibility: "PRIVATE",
        creatorId: "user-1",
        creator: { id: "user-1", username: "alice" },
        invitations: [],
      },
    ]);
    const markup = renderToStaticMarkup(
      await WorkspacePage({
        searchParams: Promise.resolve({ edit: "owned" }),
      }),
    );
    expect(markup).toContain("Modifier la carte");
    expect(markup).toContain("Supprimer");
  });

  it("does not open the editor for a shared map", async () => {
    mocks.listUserMaps.mockResolvedValue([
      {
        id: "shared",
        name: "Partagée",
        description: "Texte",
        visibility: "PRIVATE",
        creatorId: "user-2",
        creator: { id: "user-2", username: "bob" },
        invitations: [{ role: "EDITOR" }],
      },
    ]);
    const markup = renderToStaticMarkup(
      await WorkspacePage({
        searchParams: Promise.resolve({ edit: "shared" }),
      }),
    );
    expect(markup).toContain("Nouvelle carte");
    expect(markup).not.toContain("Modifier la carte");
  });
});
