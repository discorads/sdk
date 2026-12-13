# RULE : Architecture — un dossier par domaine, une classe seulement quand elle porte un état

## Contexte

Le 2026-12-12, l'aide discord.js a grossi dans un seul fichier de 230 lignes (`src/discordjs/command.ts`)
qui mélangeait la définition de la commande, le routage, les appels à DiscorAds et le rendu des
cartes, pendant que le cœur du SDK restait à plat dans `src/`. Nolan a demandé une architecture
claire, sans surcouche. Le découpage qui a suivi (quatre fichiers par module, des services d'une
seule méthode, trois objets pour un même serveur) était trop fin : il a été allégé le 2026-12-13.

## Règle à appliquer

1. Lire `ARCHITECTURE.md` avant de créer ou de déplacer un fichier sous `src/`, et suivre sa section
   « Where a new file goes ».
2. Un dossier par domaine (`core`, `client`, `guilds`, `discordjs`). Nommer chaque fichier
   `<chose>.<rôle>.ts` d'après ce qu'il contient ; son test vit à côté de lui.
3. Déclarer tout appel à l'API avec `endpoint()` dans le `*.schema.ts` de son domaine, avec un schéma
   d'entrée et un schéma de sortie, à côté des types qu'il décrit. Jamais de chemin d'API ni de
   `fetch` ailleurs. Pas de fichier à part pour quelques types : ils vivent avec leur schéma.
4. Respecter le tableau des imports de `ARCHITECTURE.md` ; chaque dossier de `src/` y a sa ligne.
5. Une classe n'existe que si elle porte un état ou des dépendances servant à plusieurs méthodes.
   Une classe d'une seule méthode, ou sans état, devient une fonction ; les données (types,
   schémas, textes) restent des données. Les objets s'emboîtent par composition
   (`DiscorAdsClient` → `GuildClient` → `HttpClient`) ou par héritage quand il retire du code
   (`BackendClient` étend `HttpClient`).
6. `tests/architecture.test.ts` vérifie les imports : un échec se corrige en déplaçant le code, jamais
   en élargissant la liste autorisée sans le dire à Nolan.
7. Toute nouvelle couche ou tout nouveau dossier met `ARCHITECTURE.md` à jour dans le même commit.

## Exemple

- ❌ **Avant (incorrect)** : `tag.interface.ts` de cinq lignes, `tag.schema.ts`, et un `TagService`
  dont la seule méthode appelle un endpoint, branché dans `DiscorAdsClient`.
- ✅ **Après (correct)** : `Tag`, son schéma et l'endpoint `tags` dans `discorads.schema.ts`, la
  méthode `tags()` dans `DiscorAdsClient`, le test dans `discorads.client.test.ts`.
