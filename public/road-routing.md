# @mapper/road-routing

`@mapper/road-routing` est le moteur headless d’itinéraires routiers de Mapper.
Il est actuellement pré-packagé dans `road-routing/` avant sa publication en
package indépendant.

## Fonctions publiques

- `nearestRoadRouteLocation(roads, point, maximumDistance)` projette un point
  sur une route accessible aux véhicules.
- `createRoadRoutingGraph(roads, extraLocations?)` construit le graphe orienté.
- `findFastestRoadRoute(roads, start, end, vehicle?)` calcule un trajet A → B.
- `findFastestRoadRouteThrough(roads, locations, vehicle?)` calcule un trajet
  passant dans l’ordre par N points et accepte un retour au point d’origine.
- `nearestPedestrianRouteLocation` accroche un point aux voies piétonnes,
  trottoirs ou passages piétons.
- `findFastestPedestrianRoute` et `findFastestPedestrianRouteThrough` calculent
  un trajet piéton à deux ou N points.

Le profil véhicule accepte `maxSpeedKph`, `accelerationMps2` et
`decelerationMps2`. Une vitesse maximale égale à `0` signifie que le véhicule
n’ajoute aucune limite aux limitations des voiries.

## Contrats

Les types `RoadRoutingRoad`, `RoadRoutingPreset` et `RoadRoutingPoint` décrivent
uniquement les propriétés nécessaires au moteur. Les applications peuvent leur
passer des objets enrichis grâce au typage structurel TypeScript.

Le package expose `ROAD_ROUTING_CONTRACT_VERSION` pour versionner cette
frontière. Il ne dépend ni de React, ni de Next.js, ni de Prisma, ni du renderer.

Le routage piéton ne crée aucune arête sur les voies automobiles. Les chaussées
coupent les trottoirs et voies dédiées ; seules les arêtes `CROSSWALK` générées
aux passages piétons reconnectent leurs deux côtés. La vitesse de marche vaut
5 km/h par défaut et reste réglable.

Le manifeste `SavedRoadRoute` permet de sérialiser plusieurs itinéraires avec
un nom, une couleur hexadécimale, un mode de déplacement et des arrêts nommés.
Sa version courante est exposée par `SAVED_ROAD_ROUTE_SCHEMA_VERSION`.

```ts
import {
  findFastestRoadRouteThrough,
  nearestRoadRouteLocation,
  type RoadRoutingRoad,
} from "@mapper/road-routing";

const roads: RoadRoutingRoad[] = loadRoads();
const points = clicks
  .map((point) => nearestRoadRouteLocation(roads, point, 8))
  .filter((point) => point !== null);
const route = findFastestRoadRouteThrough(roads, points, { maxSpeedKph: 90 });
```
