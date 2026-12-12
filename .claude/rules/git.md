# RULE : Git — une fonctionnalité, une branche, une PR, et un dépôt propre après le merge

## Contexte

Le 2026-12-12, cinq PR ont été fusionnées dans la journée sur ce dépôt (socle, client, documentation,
déploiement, fenêtres de code). Chaque merge a laissé derrière lui une branche locale à supprimer et
un `main` local en retard. Cette règle reprend, pour ce dépôt, celle des dépôts principaux de
DiscorAds.

## Branches et PR

1. Une fonctionnalité = une branche = une PR. La branche part de `main` à jour et porte un nom
   conventionnel : `feat/…`, `fix/…`, `docs/…`, `ci/…`, `chore/…`.
2. Commits au fil de l'eau, en Conventional Commits avec scope, sans signature IA.
3. Une branche n'est poussée et sa PR ouverte qu'après le feu vert de Nolan. Merger reste sa
   décision.
4. Une fonctionnalité qui dépend d'une PR encore ouverte ne démarre pas sans lui demander comment
   procéder.

## Purge après le merge

Dès qu'une PR est fusionnée, la purge fait partie de la fonctionnalité : elle se fait tout de suite,
sans attendre qu'on la demande.

1. Vérifier le merge sur la PR : `gh pr view <n> --json state` doit répondre `MERGED`. Ce dépôt
   fusionne en squash : ni `git cherry` ni `git branch -d` ne reconnaissent la branche, l'état de la
   PR fait foi.
2. Arrêter ce qui tourne depuis la branche ou son worktree (serveur de prévisualisation de la doc,
   bot d'essai, build en mode veille) et le dire.
3. Aligner `main` : `git fetch --prune origin`, puis `git pull --ff-only origin main` si le checkout
   est sur `main` et propre, sinon `git fetch origin main:main`.
4. Supprimer le worktree de la fonctionnalité s'il y en a un : `git -C <wt> status --short` doit être
   vide (un travail non committé → s'arrêter et demander), `git -C <wt> status --short --ignored`
   nomme ce qui partira avec. Puis `git worktree remove <wt>` et `git worktree prune`.
5. Supprimer la branche locale : `git branch -D <branche>`, légitime une fois `MERGED` lu à
   l'étape 1.
6. Vérifier que la branche distante est partie : `git ls-remote --heads origin <branche>` doit être
   vide, sinon `git push origin --delete <branche>`.
7. Ne purger que son propre travail. Une branche à PR ouverte ne se supprime jamais ; une branche ou
   un worktree d'une autre session ne se purge que sur demande, après les mêmes preuves.

État attendu : `git worktree list` sans le worktree de la fonctionnalité, `git branch` sans sa
branche, `git ls-remote --heads origin` sans sa branche, et un compte rendu qui dit ce qui a été
supprimé et ce qui tourne encore.

## Exemple

- ❌ **Avant (incorrect)** : la PR est fusionnée, on enchaîne sur la suite en laissant la branche
  locale et le serveur de prévisualisation ; ou on supprime une branche « fusionnée » sur la foi de
  `git cherry`.
- ✅ **Après (correct)** : `gh pr view 5 --json state` → `MERGED`, serveur arrêté, `main` aligné,
  `git branch -D docs/code-windows`, `git ls-remote --heads origin docs/code-windows` vide.
