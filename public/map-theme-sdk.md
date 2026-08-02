# SDK de thèmes de carte Mapper

Le SDK version 1 décrit des thèmes de carte indépendants du thème de l’interface.

- Schéma JSON : `/map-theme.schema.json`
- Exemple du dépôt : `examples/map-theme-ocean.json`
- Point d’entrée TypeScript : `sdk/index.ts`
- Contrat et validateur : `src/lib/map-theme-sdk.ts`
- Documentation complète du dépôt : `docs/map-theme-sdk.md`

Le manifeste définit l’identité, le mode clair ou sombre et le rendu des éléments topographiques et routiers. Le fond, la grille, les outils et les panneaux restent fondés sur Mapper clair ou Mapper sombre. Importez le manifeste depuis **Administration → Thèmes de carte**.
