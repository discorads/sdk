---
ref: no-ad
permalink: /fr/no-ad/
title: Quand il n'y a pas de pub
description: Ne pas recevoir de pub est normal. Chaque cas revient sous forme de résultat, avec un code.
---

## Essayer chaque cas

{% include result-explorer.html %}

## Rien à afficher

| Code | Signification | Quoi faire |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | Une pub a été affichée sur ce serveur il y a moins de 30 minutes | Rien |
| `NO_FILL` | Aucun annonceur ne correspond à ce serveur pour l'instant | Rien |
| `GUILD_NOT_ENABLED` | Un administrateur a désactivé les messages sponsorisés sur ce serveur | Rien |
| `CHANNEL_NOT_ELIGIBLE` | Le salon est soumis à une limite d'âge | Rien |

Quand `retryAfterSeconds` est présent, il indique combien de temps attendre avant la prochaine pub.

## Quelque chose s'est mal passé

| Code | Signification |
| --- | --- |
| `INVALID_API_KEY` | La clé est absente ou fausse |
| `APPLICATION_DISABLED` | Votre application a été désactivée |
| `RATE_LIMITED` | Trop d'appels ; attendez `retryAfterSeconds` |
| `INVALID_REQUEST` | L'API a refusé ce qui a été envoyé |
| `NOT_FOUND` | La pub n'existe pas |
| `TIMEOUT` | Pas de réponse en deux secondes |
| `NETWORK_ERROR` | L'API est injoignable |
| `SERVER_ERROR` | L'API a échoué |
| `INVALID_RESPONSE` | La réponse est illisible |

## Un seul schéma couvre tout

```ts
const result = await discorads.guild(guildId).requestAd();
if (!result.success) return;
```

> Journalisez `result.error.code` pendant le développement. En production, un résultat sans pub ne demande rien à votre bot.
{: .tip}
