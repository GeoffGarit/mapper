import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => <span>Thème interface</span> }));
vi.mock("@/components/map-theme-manifest-editor", () => ({
  MapThemeManifestEditor: ({ templates }: { templates: unknown[] }) => <div data-template-count={templates.length}>Éditeur graphique rendu</div>,
}));
vi.mock("@mapper/map-renderer", () => ({
  BUILT_IN_MAP_THEMES: [{ id: "mapper-light" }, { id: "mapper-dark" }],
}));

import SdkEditorPage from "@/app/sdk/editor/page";
import SdkLayout from "@/app/sdk/layout";
import SdkPage from "@/app/sdk/page";

describe("SDK pages", () => {
  it("renders the public SDK shell and navigation", () => {
    const markup = renderToStaticMarkup(<SdkLayout><span>Contenu SDK</span></SdkLayout>);
    expect(markup).toContain("SDK Mapper");
    expect(markup).toContain('href="/sdk/editor"');
    expect(markup).toContain('href="/map-theme.schema.json"');
    expect(markup).toContain("Thème interface");
    expect(markup).toContain("Contenu SDK");
  });

  it("presents the package and links to its graphical editor", () => {
    const markup = renderToStaticMarkup(<SdkPage />);
    expect(markup).toContain("@mapper/map-theme-sdk · v1");
    expect(markup).toContain("Ouvrir l’éditeur graphique");
    expect(markup).toContain("Un package déjà délimité");
    expect(markup).toContain("sdk/src");
    expect(markup).toContain("@mapper/road-routing · v0.1");
    expect(markup).toContain('href="/road-routing.md"');
  });

  it("provides every built-in theme to the editor", () => {
    const markup = renderToStaticMarkup(<SdkEditorPage />);
    expect(markup).toContain("Éditeur de thème");
    expect(markup).toContain('data-template-count="2"');
    expect(markup).toContain("Importer dans l’administration");
  });
});
