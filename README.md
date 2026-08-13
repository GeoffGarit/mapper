# Mapper

Socle d’un outil de cartographie fictive sur un canevas virtuellement illimité.

## Environnement

- Next.js (App Router), React, TypeScript et Tailwind CSS
- PostgreSQL 18 avec Prisma ORM
- Docker Compose pour le développement local
- Image Docker multi-stage avec une cible de production autonome
- Authentification par e-mail ou username avec sessions persistées
- Thème clair/sombre synchronisé avec le système et le compte utilisateur
- Catalogue personnel de cartes et bibliothèque publique
- Invitations avec droits de lecture ou d’édition

## Démarrage avec Docker

Prérequis : Docker avec le plugin Compose.

```bash
cp .env.example .env
docker compose up --build
```

L’application est alors disponible sur <http://localhost:3000>. Le point de
contrôle <http://localhost:3000/api/health> vérifie réellement la connexion à
PostgreSQL.

Le code source est monté dans le conteneur avec rechargement à chaud. Si le
fichier `package-lock.json` change, les dépendances du volume Docker sont
resynchronisées automatiquement au prochain démarrage de l’application.

Au premier démarrage ou après l’ajout d’une migration :

```bash
npm run db:deploy
```

Pour arrêter les conteneurs :

```bash
docker compose down
```

Pour supprimer également les données locales :

```bash
docker compose down --volumes
```

## Développement hors Docker

PostgreSQL peut rester dans Docker tandis que Next.js tourne sur la machine :

```bash
cp .env.example .env.local
docker compose up database -d
npm install
npm run dev
```

## Commandes utiles

```bash
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run build
```

`npm run test:coverage` impose une couverture de 100 % pour chaque fichier
fonctionnel, sur les lignes, fonctions, branches et instructions. Le rapport
HTML est généré dans `coverage/index.html`.

## Intégration continue

La workflow GitHub Actions `CI` s’exécute sur chaque pull request vers `develop`
ou `main`. Elle lance la suite Jest complète, publie le rapport HTML sous
`/coverage/pr-<numéro>/` sur GitHub Pages et maintient un commentaire avec le
détail des lignes, fonctions, branches et instructions couvertes. Les rapports
ne sont jamais commités : le site est assemblé depuis des artefacts HTML
temporaires correspondant uniquement aux pull requests ouvertes. La fermeture
ou le merge d’une pull request supprime son artefact et redéploie le site sans
son rapport ; le commentaire automatique est également retiré.

Le contrôle est informatif vers `develop`. Vers `main`, le check
`CI / Contrôle de couverture` échoue si un test échoue ou si une métrique est
inférieure à 100 %. Pour le rendre effectivement obligatoire avant fusion, ce
check doit être ajouté aux règles de protection de `main` dans GitHub.

Une configuration initiale est nécessaire dans **Settings > Pages** : choisir
**GitHub Actions** comme source. Si l’environnement `github-pages` possède des
règles de déploiement, elles doivent autoriser les références de pull request.
Les pull requests provenant de forks sont volontairement limitées aux tests et
au résumé de la workflow, car leur jeton GitHub ne dispose pas des droits
d’écriture sur le dépôt.

Commandes Prisma :

```bash
npm run db:generate
npm run db:migrate -- --name nom_de_la_migration
npm run db:deploy
npm run db:studio
```

Le schéma se trouve dans `prisma/schema.prisma`. Les cartes sont privées par
défaut. Une carte publique apparaît dans `/library` et reste consultable sans
compte. Le créateur conserve toujours les droits d’édition et peut inviter un
compte existant comme lecteur ou éditeur.

## Routes principales

- `/workspace` : catalogue personnel, cartes partagées et création d’une carte
- `/library` : bibliothèque des cartes publiques, accessible sans connexion
- `/maps/:id` : fiche d’une carte et futur emplacement du canevas

## Authentification et thème

Les mots de passe sont hachés avec `scrypt`. Les sessions sont stockées en base
et identifiées par un cookie HTTP-only. Une session expire après 30 jours.

Les e-mails et usernames sont normalisés en minuscules et protégés par des
contraintes uniques PostgreSQL. Le formulaire d’inscription vérifie leur
disponibilité via `/api/auth/availability` avant l’envoi, puis le serveur refait
la vérification lors de la création effective du compte.

Le thème suit celui du système tant que l’utilisateur ne choisit pas explicitement
le mode clair ou sombre. Le choix est conservé localement pour les visiteurs et
enregistré dans le compte pour les utilisateurs connectés.

Les versions exactes des dépendances sont verrouillées dans `package-lock.json`.

## Frontière du moteur de rendu

Le rendu cartographique est consommé via l’import logique
`@mapper/map-renderer`. Il reste implémenté localement, mais son contrat de scène
JSON est versionné et ne dépend ni de Next.js, ni de Prisma, ni des actions de
l’éditeur. Cette frontière prépare son extraction ultérieure dans un package npm
réutilisable par d’autres applications.

Le catalogue intégré et l’application visuelle des thèmes passent également
par cette façade. Leurs variables `--map-*` sont isolées sur la couche de rendu,
de sorte que les outils et panneaux de Mapper restent pilotés par le thème de
l’interface.

L’architecture et la procédure d’extraction sont décrites dans
[`docs/map-renderer-architecture.md`](docs/map-renderer-architecture.md).

## Frontière du moteur d’itinéraires

Le calcul routier est consommé directement via `@mapper/road-routing`. Le
package local autonome vit dans `road-routing/` et n’importe aucun composant de
l’éditeur, du renderer, de Next.js ou de Prisma. Ses contrats structurels
acceptent les routes du modèle actuel ainsi que les modèles plus riches de
futurs sous-projets.

L’API couvre la projection sur le réseau, la création du graphe orienté, les
trajets à deux ou N points, les boucles, les voies et l’estimation physique du
temps. Son intégration et sa procédure d’extraction sont documentées dans
[`docs/road-routing.md`](docs/road-routing.md).
