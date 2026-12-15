---
ref: display-rules
permalink: /fr/display-rules/
title: Règles d'affichage
description: Cinq règles gardent les pubs correctes pour les membres. Le SDK et l'API en appliquent la plupart à votre place.
---

## Les règles

1. **Coupées quand un serveur le demande.** Un administrateur de serveur peut désactiver les messages sponsorisés à tout moment, puis les réactiver.
2. **Toujours signalée.** Chaque pub porte la mention **Sponsorisé**, ou **Sponsored** sur les serveurs non francophones.
3. **Après votre réponse, jamais dedans.** La pub est un message à part, posté une fois que votre bot a répondu.
4. **Jamais en message privé, jamais dans un salon soumis à une limite d'âge.**
5. **Au plus une pub par minute et par serveur.**
{: .steps}

## Qui applique quoi

| Règle | Appliquée par |
| --- | --- |
| Interrupteur | L'API |
| Mention | L'API, dans le message |
| Message séparé | Vous |
| Pas de message privé | Vous : n'appelez `requestAd()` que pour un serveur |
| Pas de salon à limite d'âge | Le SDK, quand vous passez `nsfw` |
| Une pub par minute | L'API, et la mémoire du SDK |

## Aucune donnée de membre

Le SDK envoie l'identifiant du serveur, sa langue, son nom, sa description et son nombre de membres, et rien sur les personnes qui s'y trouvent : ni identifiant d'utilisateur, ni contenu de message, ni liste de membres.

> Une application qui retire la mention ou poste des pubs en message privé est désactivée.
{: .danger}
