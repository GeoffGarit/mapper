# Préparation du futur package de rendu

Le moteur de rendu de carte reste local au dépôt pour le moment. L’application le consomme toutefois via l’import logique `@mapper/map-renderer`, comme elle consommerait un futur package npm.

Cet alias est résolu vers `src/map-renderer/index.ts` dans `tsconfig.json` et `vitest.config.ts`. Lors de l’extraction, il faudra remplacer cet alias par une dépendance npm sans changer les composants de l’éditeur.

## Répartition des responsabilités

Le moteur de rendu reçoit des données et produit des couches SVG. Il ne doit dépendre ni de Next.js, ni de Prisma, ni des actions serveur, ni de l’authentification, ni des formulaires de l’éditeur.

Le futur package est responsable :

- du contrat de scène et des types géométriques publics ;
- du rendu des routes, intersections, ronds-points et équipements routiers ;
- du rendu des surfaces topographiques et des masques d’effacement ;
- de l’application visuelle des manifestes de thèmes de carte ;
- des calculs géométriques nécessaires au rendu et à l’inspection des routes ;
- du préfixage de ses identifiants SVG afin que plusieurs rendus puissent cohabiter dans une page.
- du catalogue des thèmes intégrés, de leur résolution et de la conversion des
  manifestes en variables CSS `--map-*` strictement limitées au rendu ;
- de la validation des thèmes relus depuis un stockage, sans connaître ce
  stockage.

L’application Mapper reste responsable :

- de la création et de l’édition des objets ;
- de la persistance, des migrations et des conversions depuis Prisma ;
- des permissions, de l’authentification et des invitations ;
- des barres d’outils, panneaux d’information et raccourcis ;
- de la persistance Prisma du catalogue de thèmes et des préférences de carte ;
- de la sélection et des aperçus temporaires propres à une session d’édition.

## Contrat de scène

`createMapRendererScene` construit actuellement un document conforme à `MapRendererScene` :

```ts
import {
  createMapRendererScene,
  type MapRendererScene,
} from "@mapper/map-renderer";

const scene: MapRendererScene = createMapRendererScene({
  waterAreas,
  forestAreas,
  reliefAreas,
  eraserStrokes,
  roadSegments,
});
```

Le contrat porte un `schemaVersion` égal à `1`. Il est exclusivement composé de valeurs sérialisables en JSON : chaînes, nombres, booléens, tableaux et objets simples. Il ne doit jamais contenir d’instances Prisma, de dates, d’éléments React ou de callbacks.

Les coordonnées utilisent le repère métrique de la carte. Les identifiants d’objets sont opaques et stables. Un changement incompatible du document de scène devra incrémenter sa version et fournir une migration explicite.

## API de rendu locale

La façade expose actuellement :

- `MapRendererDefs`, pour les motifs, filtres et masques SVG ;
- `MapRendererLayer`, pour les couches permanentes d’une scène ;
- `MapAreaLayer`, pour les surcouches de sélection de l’éditeur ;
- les composants routiers de bas niveau et leurs fonctions géométriques ;
- `mapRendererIds`, qui crée des identifiants SVG isolés par instance ;
- le contrat de scène, les presets routiers utiles au rendu et l’intégration des thèmes.

La façade exporte aussi `BUILT_IN_MAP_THEMES`, `findBuiltInMapTheme`,
`mapThemeFromRecord`, `mapThemeStyle` et le type `MapTheme`. Leur
implémentation se trouve dans `src/map-renderer` et ne dépend de l’application
que par le contrat public `@mapper/map-theme-sdk`. Le validateur du SDK reste
dans son package distinct et n’a pas vocation à être absorbé par le moteur de
rendu.

La frontière exporte également l’interface `MapThemeSdk` et son adaptateur
officiel `mapThemeSdk`. L’interface ne contient aucune référence à Zod : elle
décrit seulement la version du contrat et les opérations de création, de
parsing et de garde de type. `mapThemeFromRecord` accepte explicitement une
implémentation de cette interface, avec `mapThemeSdk` comme valeur par défaut.
Le moteur peut donc être testé ou embarqué avec un autre adaptateur compatible
sans couplage à l’implémentation du validateur.

## Isolation des thèmes

`mapThemeStyle` ne produit que des propriétés préfixées par `--map-`. Mapper
applique ces propriétés à la couche visuelle interne du canevas, identifiée par
`data-map-renderer-theme`, et non au conteneur de la page. Le fond, la grille,
la topographie et les routes suivent ainsi le thème de carte, tandis que
l’en-tête, les barres d’outils et les panneaux d’information continuent
d’hériter du thème d’interface `data-theme` de Mapper.

Cette séparation DOM fait partie de la frontière d’intégration : une
application consommatrice peut placer ses propres contrôles autour du rendu
sans leur transmettre les couleurs ni le `color-scheme` du manifeste de carte.

Le `rendererId` fourni aux composants doit être unique dans le document HTML. Il empêche les collisions de filtres et de masques lorsque plusieurs cartes sont affichées simultanément.

## Extraction future

L’extraction pourra se faire sans modifier le format stocké en base :

1. déplacer `src/map-renderer` et les implémentations de rendu qu’il réexporte dans un dépôt de package ;
2. remplacer les alias internes du moteur par des imports relatifs au package ;
3. déclarer React comme dépendance pair, `@mapper/map-theme-sdk` comme
   dépendance de contrat et publier les entrées ESM et TypeScript ;
4. ajouter le package à `package.json` puis supprimer les alias locaux `@mapper/map-renderer` ;
5. conserver dans Mapper les adaptateurs entre Prisma et `MapRendererScene`,
   ainsi que la persistance du catalogue de thèmes ;
6. exécuter les mêmes tests de contrat et de rendu dans le package extrait.

Le SDK de thèmes existant et le futur moteur de rendu devront partager les
versions de contrat qu’ils prennent en charge, sans lier le thème de
l’interface au thème de la carte.
