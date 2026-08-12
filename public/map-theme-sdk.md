# SDK de thèmes de carte Mapper

Le SDK version 1 décrit des thèmes de carte indépendants du thème de l’interface.

- Schéma JSON : `/map-theme.schema.json`
- Exemple du dépôt : `examples/map-theme-ocean.json`
- Interface et éditeur graphique : `/sdk`
- Point d’entrée TypeScript : `sdk/src/index.ts`
- Contrat et validateur : `sdk/src/manifest.ts`
- Schéma du futur package : `sdk/schema/map-theme.schema.json`
- Documentation complète du dépôt : `docs/map-theme-sdk.md`

Le manifeste définit l’identité, le mode clair ou sombre et le rendu des éléments topographiques et routiers. Le fond, la grille, les outils et les panneaux restent fondés sur Mapper clair ou Mapper sombre. Créez-le dans l’éditeur graphique, puis importez-le depuis **Administration → Thèmes de carte**.
