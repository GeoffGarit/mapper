# `@mapper/map-theme-sdk`

Package embarqué qui définit le contrat public des thèmes cartographiques Mapper.
Il est volontairement isolé du code Next.js, de Prisma et du moteur de rendu afin
de pouvoir être extrait et publié ultérieurement sans modifier son API.

## API publique

```ts
import {
  MAP_THEME_SDK_VERSION,
  createMapThemeManifest,
  isMapThemeManifest,
  parseMapThemeManifest,
  type MapThemeManifest,
} from "@mapper/map-theme-sdk";
```

- `parseMapThemeManifest` valide une donnée inconnue et retourne un manifeste typé.
- `isMapThemeManifest` fournit un garde de type sans lever d’exception.
- `createMapThemeManifest` valide les objets créés en TypeScript.
- `schema/map-theme.schema.json` expose le contrat aux outils non TypeScript.

Dans ce monorepo, les alias TypeScript et Vitest pointent directement sur
`sdk/src/index.ts`. Une future publication devra compiler `src/` vers `dist/`,
retirer `private: true` et faire pointer `exports` vers les fichiers compilés.
