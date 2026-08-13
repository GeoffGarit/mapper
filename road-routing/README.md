# @mapper/road-routing

Moteur de calcul d’itinéraires routiers sans interface graphique, pré-packagé
pour être partagé par plusieurs projets Mapper.

Le package n’importe ni React, ni Next.js, ni Prisma, ni le renderer. Il accepte
des objets structurels minimaux et peut donc être branché sur différents modèles
de données sans adaptateur tant que leurs champs routiers sont compatibles.

## API publique

- `nearestRoadRouteLocation` projette un point sur une infrastructure routière.
- `createRoadRoutingGraph` construit le graphe orienté et respecte les sens de circulation.
- `findFastestRoadRoute` calcule un trajet entre deux points.
- `findFastestRoadRouteThrough` calcule un trajet ordonné à travers N points, y compris une boucle vers l’origine.
- `nearestPedestrianRouteLocation` projette un point sur une voie piétonne, un trottoir ou un passage piéton.
- `nearestPedestrianPathLocation` effectue la même projection sur des chemins déjà calculés, pour les interactions fréquentes comme le survol d’une carte.
- `createPedestrianRoutingGraph` construit le graphe piéton sans utiliser les voies automobiles.
- `findFastestPedestrianRoute` et `findFastestPedestrianRouteThrough` calculent les trajets piétons à deux ou N arrêts.
- `DEFAULT_ROAD_VEHICLE_PROFILE` expose les accélérations, décélérations et la vitesse véhicule par défaut.
- `DEFAULT_ROAD_PEDESTRIAN_PROFILE` expose la vitesse de marche par défaut, fixée à 5 km/h.
- `createSavedRoadRoute` et les helpers de collection modélisent plusieurs trajets sérialisables avec nom, couleur et arrêts nommés.
- `ROAD_ROUTING_CONTRACT_VERSION` versionne la frontière de données publique.

Le résultat contient la distance, les temps estimé et libre, les intersections,
les étapes par voie et la polyligne lissée destinée à l’affichage.

## Exemple

```ts
import {
  findFastestRoadRoute,
  nearestRoadRouteLocation,
  type RoadRoutingRoad,
} from "@mapper/road-routing";

const roads: RoadRoutingRoad[] = loadRoads();
const start = nearestRoadRouteLocation(roads, { x: 10, y: 20 }, 8);
const end = nearestRoadRouteLocation(roads, { x: 400, y: 150 }, 8);

const route = start && end
  ? findFastestRoadRoute(roads, start, end, { maxSpeedKph: 90 })
  : null;
```

Une vitesse véhicule `maxSpeedKph` égale à `0` signifie « sans limite propre au
véhicule » : les limitations de chaque route restent appliquées.

## Routage piéton

Le graphe piéton utilise uniquement le centre des infrastructures de catégorie
`PEDESTRIAN` et les trottoirs déclarés par `sidewalkLeft` ou `sidewalkRight`.
Il retire les portions qui traverseraient une chaussée et les remplace par une
connexion seulement lorsque la topologie du carrefour définit un passage
piéton. Les chemins piétons sont toujours utilisables dans les deux sens.

## Trajets enregistrables

`SavedRoadRoute` est un manifeste JSON versionné. Il contient un identifiant, un
nom, une couleur hexadécimale, le mode `VEHICLE` ou `PEDESTRIAN`, les profils de
vitesse et une liste ordonnée d’arrêts nommés. L’application peut donc conserver
plusieurs manifestes et recalculer leur géométrie lorsque le réseau évolue.
