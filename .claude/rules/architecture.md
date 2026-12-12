# RULE : Architecture — chaque fichier dans sa couche

## Contexte

Le 2026-12-12, l'aide discord.js a grossi dans un seul fichier de 230 lignes (`src/discordjs/command.ts`)
qui mélangeait la définition de la commande, le routage, les appels à DiscorAds et le rendu des
cartes, pendant que le cœur du SDK restait à plat dans `src/`. Nolan a demandé une architecture
claire, sans surcouche.

## Règle à appliquer

1. Lire `ARCHITECTURE.md` avant de créer ou de déplacer un fichier sous `src/`, et suivre sa section
   « Where a new file goes ».
2. Nommer chaque fichier `<chose>.<rôle>.ts` (`interface`, `schema`, `service`, `client`, `cache`,
   `test`) et le ranger dans le dossier de son module ; son test vit à côté de lui.
3. Déclarer tout appel à l'API comme un `Endpoint` dans le `*.schema.ts` de son module, avec un schéma
   d'entrée et un schéma de sortie. Jamais de chemin d'API ni de `fetch` ailleurs.
4. Respecter le tableau des imports de `ARCHITECTURE.md`. Un module n'importe jamais un autre module :
   ce qui en relie deux vit dans `client/`.
5. Ce qui porte un état ou des dépendances est une classe qui les reçoit dans son constructeur ; les
   données (interfaces, schémas, textes) restent des données.
6. `tests/architecture.test.ts` vérifie les imports : un échec se corrige en déplaçant le code, jamais
   en élargissant la liste autorisée sans le dire à Nolan.
7. Toute nouvelle couche ou tout nouveau dossier met `ARCHITECTURE.md` à jour dans le même commit.

## Exemple

- ❌ **Avant (incorrect)** : ajouter un appel en écrivant son chemin et son type de retour dans le
  service, sans schéma.
- ✅ **Après (correct)** : l'`Endpoint` et ses schémas dans `guild.schema.ts`, la méthode dans
  `guild.service.ts`, le type dans `guild.interface.ts`, le test dans `guild.test.ts`.
