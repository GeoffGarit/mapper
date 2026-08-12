# SDK de thèmes de carte Mapper

Le SDK de thèmes concerne uniquement le rendu des cartes. Il ne modifie jamais les préférences `LIGHT`, `DARK` ou `SYSTEM` de l’interface.

## Contrat

Un thème est un manifeste JSON conforme à la version `1`. Le futur package est déjà isolé dans `sdk/` : son point d’entrée public se trouve dans `sdk/src/index.ts`, son implémentation dans `sdk/src/manifest.ts`, et son schéma portable dans `sdk/schema/map-theme.schema.json`. La copie servie par l’application reste disponible dans `public/map-theme.schema.json`.

Le package embarqué ne dépend ni de Next.js, ni de Prisma, ni du moteur de rendu. L’application et le futur package `@mapper/map-renderer` le consomment exclusivement via l’alias public `@mapper/map-theme-sdk`. Lors de son extraction, il suffira de compiler `sdk/src` vers `dist`, d’adapter les chemins d’export et de publier le dossier.

## Interface avec le moteur de rendu

Le futur package `@mapper/map-renderer` expose un contrat sans dépendance à
Zod pour dialoguer avec ce SDK :

```ts
import {
  mapThemeFromRecord,
  mapThemeSdk,
  type MapThemeSdk,
} from "@mapper/map-renderer";

declare const unknownManifest: unknown;

const sdk: MapThemeSdk = mapThemeSdk;
const theme = mapThemeFromRecord(
  { id: "ocean-atlas", manifest: unknownManifest },
  sdk,
);
```

`MapThemeSdk` décrit la version supportée ainsi que `createManifest`,
`parseManifest` et `isManifest`. `mapThemeSdk` adapte l’implémentation officielle
de `@mapper/map-theme-sdk`. Une application hôte peut fournir un autre
adaptateur structurellement compatible sans importer le schéma Zod dans le
moteur de rendu.

```ts
import {
  createMapThemeManifest,
  MAP_THEME_SDK_VERSION,
  type MapThemeManifest,
} from "@mapper/map-theme-sdk";

const theme: MapThemeManifest = createMapThemeManifest({
  schemaVersion: MAP_THEME_SDK_VERSION,
  // manifeste complet
});
```

Un exemple importable est fourni dans `examples/map-theme-ocean.json`.

## Identité et compatibilité

- `schemaVersion` vaut actuellement `1`.
- `id` est stable, unique, en minuscules et au format kebab-case.
- Un thème importé ne peut pas reprendre l’identifiant d’un thème intégré.
- `mode` vaut `LIGHT` ou `DARK`. Il sélectionne le socle visuel **Mapper clair** ou **Mapper sombre** de l’espace carte, jamais le thème de l’interface générale.
- Les champs inconnus sont refusés afin de détecter les erreurs et les évolutions incompatibles.

## Couleurs

Toutes les couleurs utilisent `#RRGGBB` ou `#RRGGBBAA`. Le canal alpha est utile pour la grille.

La section `canvas` reste requise dans les manifestes v1 pour leur compatibilité, mais ses couleurs ne sont plus appliquées. Le fond, la grille, les barres d’outils et les panneaux utilisent exclusivement le socle Mapper correspondant à `mode`.

La section optionnelle `topography` personnalise les couleurs et contours des forêts, de l’eau et du relief. En son absence, les valeurs topographiques Mapper historiques sont utilisées.

La section `roads` contrôle :

- les chaussées routières et piétonnes, avec `motorwaySurface` pour différencier les autoroutes ;
- les marquages, lignes centrales, flèches et contours autoroutiers via les variantes optionnelles préfixées par `motorway` ;
- l’effet de surface `NONE`, `ASPHALT`, `PAVED` ou `GRAVEL` via `surfaceEffect`, avec des variantes ciblées pour les routes urbaines, rurales, piétonnes, les trottoirs et les pistes cyclables ;
- les trottoirs et pistes cyclables ;
- les lignes de voies, lignes centrales et flèches ;
- les contours, terre-pleins et glissières ;
- les motifs de tirets `laneDash` et `centerDash`.

Les motifs sont deux nombres séparés par un espace, par exemple `"5 4"`.

`surfaceEffect` sert de repli aux chaussées urbaines et rurales. Les clés `urbanSurfaceEffect`, `ruralSurfaceEffect`, `pedestrianSurfaceEffect`, `sidewalkSurfaceEffect` et `cycleTrackSurfaceEffect` permettent de cibler les surfaces sans modifier leur géométrie. `PAVED` applique un petit pavage régulier calculé dans le repère longitudinal de la route, `GRAVEL` un gravillonnage discontinu, et `pavingJoint` règle la couleur des joints et granulats. Le pavage suit les courbes, conserve une phase spatiale stable entre les sections d’un même axe et reçoit un repère propre aux intersections. Ces effets ne déplacent ni les voies, ni les intersections, ni les marquages.

Les options `showLaneMarkings`, `showCenterLine`, `showMedians`, `showBarriers`, `showCrosswalks` et `showDividedDirectionArrows` pilotent uniquement la visibilité. Elles ne changent jamais les positions, largeurs ou points des objets.

Toutes ces clés, les clés autoroutières et `outlineWidth` sont optionnelles pour préserver la compatibilité des manifestes v1 existants. En leur absence, le rendu complet historique de Mapper est utilisé.

## Tester et importer

1. Ouvrir l’éditeur graphique sur `/sdk/editor` et partir d’un thème intégré, ou valider directement le JSON avec `public/map-theme.schema.json` ou `parseMapThemeManifest`.
2. Ajuster l’identité, les palettes, les textures et la visibilité des infrastructures avec l’aperçu instantané.
3. Copier ou télécharger le manifeste généré.
4. Ouvrir **Administration → Thèmes de carte**, puis coller le manifeste ou sélectionner le fichier JSON.
5. Importer le thème.

Un thème tiers utilisé par une carte ou une préférence d’éditeur ne peut pas être supprimé.

## Évolution du SDK

Une future évolution incompatible utilisera une nouvelle valeur de `schemaVersion`. Les manifestes v1 resteront identifiables et pourront être migrés explicitement, sans interprétation silencieuse.
