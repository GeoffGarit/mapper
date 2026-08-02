# SDK de thèmes de carte Mapper

Le SDK de thèmes concerne uniquement le rendu des cartes. Il ne modifie jamais les préférences `LIGHT`, `DARK` ou `SYSTEM` de l’interface.

## Contrat

Un thème est un manifeste JSON conforme à la version `1`. Le point d’entrée TypeScript se trouve dans `sdk/index.ts`, son implémentation dans `src/lib/map-theme-sdk.ts`, et le schéma portable dans `public/map-theme.schema.json`.

```ts
import {
  createMapThemeManifest,
  MAP_THEME_SDK_VERSION,
  type MapThemeManifest,
} from "./sdk";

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

1. Valider le JSON avec `public/map-theme.schema.json` ou `parseMapThemeManifest`.
2. Ouvrir **Administration → Thèmes de carte**.
3. Coller le manifeste ou sélectionner le fichier JSON.
4. Vérifier l’émulation de la topographie et des voiries sur le socle Mapper clair ou sombre.
5. Importer le thème.

Un thème tiers utilisé par une carte ou une préférence d’éditeur ne peut pas être supprimé.

## Évolution du SDK

Une future évolution incompatible utilisera une nouvelle valeur de `schemaVersion`. Les manifestes v1 resteront identifiables et pourront être migrés explicitement, sans interprétation silencieuse.
