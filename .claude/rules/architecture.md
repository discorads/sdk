# RULE : Architecture — chaque fichier dans sa couche

## Contexte

Le 2026-12-12, l'aide discord.js a grossi dans un seul fichier de 230 lignes (`src/discordjs/command.ts`)
qui mélangeait la définition de la commande, le routage, les appels à DiscorAds et le rendu des
cartes, pendant que le cœur du SDK restait à plat dans `src/`. Nolan a demandé une architecture
claire, sans surcouche.

## Règle à appliquer

1. Lire `ARCHITECTURE.md` avant de créer ou de déplacer un fichier sous `src/`, et suivre sa section
   « Where a new file goes ».
2. Respecter le tableau des imports : `core/` n'importe que `core/` ; `resources/` importe `core/` et
   `resources/` ; `discordjs/` passe par l'entrée publique `index.ts` et `core/result.ts`.
3. Dans `discordjs/command/` : le routage dans `handler.ts`, ce que fait une sous-commande dans
   `actions.ts`, le rendu dans `views/`, les phrases dans `locales/`. Un fichier qui fait deux de ces
   choses est à découper.
4. `tests/architecture.test.ts` vérifie le tableau des imports : un échec se corrige en déplaçant le
   code, jamais en élargissant la liste autorisée sans le dire à Nolan.
5. Toute nouvelle couche ou tout nouveau dossier met `ARCHITECTURE.md` à jour dans le même commit.

## Exemple

- ❌ **Avant (incorrect)** : ajouter une sous-commande en écrivant son appel à l'API, son texte et sa
  carte dans `handler.ts`.
- ✅ **Après (correct)** : la branche dans `handler.ts`, l'action dans `actions.ts`, la carte dans
  `views/command-cards.ts`, les phrases dans `locales/en.ts` et `locales/fr.ts`.
