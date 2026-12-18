---
ref: display-rules
permalink: /fr/display-rules/
title: Règles d'affichage
description: Cinq règles gardent les pubs justes pour les membres. L'API et le SDK en appliquent la plupart.
---

## Les règles

1. **Coupées quand un serveur le demande.** Un administrateur de serveur peut désactiver les messages sponsorisés à tout moment, et les réactiver.
2. **Toujours signalées.** Chaque pub porte la mention **Sponsored**, ou **Sponsorisé** sur les serveurs francophones.
3. **Après votre réponse, jamais dedans.** La pub est un message à part, posté une fois que votre bot a répondu.
4. **Jamais en message privé, jamais dans un salon réservé aux adultes.**
5. **Une pub par minute au plus sur chaque serveur.**
{: .steps}

## Qui applique quoi

| Règle | Appliquée par |
| --- | --- |
| Interrupteur | L'API |
| Mention | L'API, dans le message |
| Message à part | Votre bot ; `sendAd()` poste un message de suivi |
| Pas de message privé | Votre bot : n'appelez `requestAd()` que pour un serveur. `sendAd()` refuse hors d'un serveur |
| Pas de salon réservé aux adultes | Le SDK, quand vous passez `nsfw`. `sendAd()` le lit dans le salon |
| Une pub par minute | L'API, et la mémoire du `GuildClient` |

## Aucune donnée de membre

Le SDK envoie l'identifiant du serveur, sa langue, son nom, sa description et son nombre de membres, et rien sur les personnes qui s'y trouvent : aucun identifiant d'utilisateur, aucun contenu de message, aucune liste de membres.

> Une application qui retire la mention ou poste des pubs en message privé est désactivée.
{: .danger}
