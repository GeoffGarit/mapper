# Calcul d’itinéraire routier

## Package réutilisable

Le moteur est pré-packagé dans `road-routing/` sous le nom
`@mapper/road-routing`. Son point d’entrée public est
`road-routing/src/index.ts` et ses contrats minimaux sont définis dans
`road-routing/src/contracts.ts`. Il ne dépend ni de React, ni de Next.js, ni de
Prisma, ni du renderer ou de l’éditeur.

L’application consomme ce point d’entrée via l’alias `@mapper/road-routing`.
Une extraction ultérieure consistera donc à compiler le dossier, publier le
package puis remplacer l’alias par la dépendance npm, sans modifier les appels
du produit. La version `ROAD_ROUTING_CONTRACT_VERSION` permet aux sous-projets
de vérifier explicitement la version du contrat de données utilisée.

Les types publics `RoadRoutingRoad`, `RoadRoutingPreset` et
`RoadRoutingPoint` sont structurels : un sous-projet peut fournir des objets
plus riches sans importer les modèles propres à Mapper.

Le package expose également un manifeste `SavedRoadRoute` sérialisable et
versionné. Une collection peut contenir plusieurs itinéraires ; chacun possède
un nom, une couleur, un mode de déplacement et une suite d’arrêts identifiés et
nommés. La géométrie calculée n’est pas persistée : elle est recalculée depuis
les ancrages, ce qui lui permet de suivre l’évolution du réseau.

Le calcul d’itinéraire utilise les axes rendus par Mapper comme un graphe
orienté. Il reste local au navigateur et ne modifie pas les objets de la carte.

## Construction du graphe

- les extrémités, intersections et points A/B deviennent des nœuds ;
- chaque portion entre deux nœuds devient une arête ;
- `lanesForward > 0` autorise une arête dans le sens des points de l’axe ;
- `lanesBackward > 0` autorise l’arête inverse ;
- les infrastructures `PEDESTRIAN` sont exclues du routage automobile ;
- le coût d’une arête est son temps de parcours : `longueur / vitesse`.

Le moteur applique Dijkstra sur ce coût et retourne donc le trajet le plus
rapide, qui peut être plus long en distance. Les ronds-points sont déjà décrits
comme des axes à sens unique et suivent les mêmes règles. Le routage suit leur
anneau dans son sens de circulation : les anciens tronçons masqués dans l’îlot
central sont exclus, et une route tangente est raccordée malgré les infimes
écarts numériques produits par les courbes.

Aux carrefours, le tracé affiché quitte progressivement la voie d’approche et
rejoint la voie de sortie avec une courbe de Bézier alignée sur leurs tangentes.
La trajectoire ne passe donc pas par un angle au centre géométrique du carrefour.

## Interface

L’outil **Réseaux de transports → Itinéraire** accroche une suite ordonnée de
points A, B, C… au réseau automobile. Chaque nouveau clic ajoute une étape ; le
trajet passe par toutes les étapes dans cet ordre. **Annuler le dernier** retire
la dernière étape, tandis qu’un clic droit ou **Effacer** réinitialise le calcul.
Après avoir placé au moins deux points, cliquer de nouveau sur le point A ferme
la boucle, calcule le retour au départ et termine l’ajout de points. **Annuler la
fermeture** permet de reprendre l’ajout d’étapes.

Le sélecteur **Véhicule / Piéton** change de graphe et réinitialise les points
incompatibles déjà posés. En mode piéton, l’accroche cible uniquement les voies
dédiées, les trottoirs et les passages piétons. La vitesse de marche est
réglable et vaut 5 km/h par défaut.

Le temps estimé applique les limitations de chaque voirie et la vitesse maximale
du véhicule (`0` signifie illimitée). Le profil actuel utilise une accélération
de 2,5 m/s² et un freinage de 3,5 m/s². Le véhicule part et arrive à l’arrêt,
adapte sa vitesse aux changements de limitation et ralentit aux intersections :
40 km/h tout droit, 25 km/h à droite ou dans un rond-point, 20 km/h à gauche et
10 km/h pour un demi-tour. Les étapes intermédiaires n’imposent pas d’arrêt.

Sur une infrastructure multivoie, la voie n°1 est la plus à droite dans le sens
de circulation et reste la voie préférée. Un virage à gauche ou un demi-tour
prépare la voie la plus à gauche, puis le trajet revient sur la voie de droite
après le carrefour.

## Debug routier

Les pointillés orange identifient chaque voie et son sens. Aux intersections,
les courbes vertes relient chaque voie entrante à toutes les voies sortantes
compatibles. Les sorties à contresens et les demi-tours sur le même bras sont
exclus.

## Routage piéton

Le graphe piéton est distinct du graphe automobile. Il contient uniquement :

- le centre des voies dont la catégorie est `PEDESTRIAN` ;
- les bandes de trottoir `sidewalkLeft` et `sidewalkRight` ;
- les connexions de passages piétons déduites de la topologie des carrefours.

Une chaussée crée une coupure dans les chemins piétons. Cette coupure n’est
reconnectée que par une arête `CROSSWALK` lorsqu’un passage piéton existe ; un
piéton ne peut donc pas traverser arbitrairement depuis un trottoir. Toutes les
infrastructures piétonnes sont bidirectionnelles. La vitesse de marche est
réglable et vaut 5 km/h par défaut.

Les points d’entrée publics sont `nearestPedestrianRouteLocation`,
`createPedestrianRoutingGraph`, `findFastestPedestrianRoute` et
`findFastestPedestrianRouteThrough`.

## Persistance applicative

Le modèle Prisma `SavedRoadRoute` relie plusieurs itinéraires à une même carte.
Les fonctions de `src/lib/saved-road-routes.ts` couvrent la liste, la création,
la modification et la suppression avec les droits de lecture et d’édition de
la carte. Aucun de ces services n’est encore branché à l’interface.
