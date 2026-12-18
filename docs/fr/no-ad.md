---
ref: no-ad
permalink: /fr/no-ad/
title: Quand il n'y a pas de pub
description: Ne pas recevoir de pub est une issue normale. L'appel se résout en résultat en échec avec un code, et votre bot continue.
---

## Essayer chaque cas

{% include result-explorer.html %}

## Raisons de l'absence de pub

La demande a abouti, mais aucune pub n'est affichée. Votre bot n'a rien à faire.

| Code | Cause | `retryAfterSeconds` |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | Une pub a été affichée sur ce serveur il y a moins d'une minute | Secondes avant la prochaine pub possible |
| `NO_FILL` | Aucune pub ne correspond à ce serveur pour l'instant | 15 |
| `GUILD_NOT_ENABLED` | Un administrateur a désactivé les messages sponsorisés sur ce serveur | Quand l'API le fixe |
| `CHANNEL_NOT_ELIGIBLE` | Le salon est réservé aux adultes, ou l'interaction n'a pas eu lieu sur un serveur | — |

Tant que `retryAfterSeconds` court, le `GuildClient` répond à `requestAd()` de mémoire avec le même code, sans appeler l'API.

## Échecs

L'appel a échoué entre votre bot, DiscorAds et Discord. Votre bot continue de la même façon ; seuls les codes de configuration, `INVALID_API_KEY` et `APPLICATION_DISABLED`, demandent votre attention.

| Code | Cause |
| --- | --- |
| `INVALID_API_KEY` | La clé est absente ou fausse |
| `APPLICATION_DISABLED` | Votre application a été désactivée |
| `RATE_LIMITED` | Trop d'appels ; attendez `retryAfterSeconds` |
| `INVALID_REQUEST` | Les valeurs envoyées ne correspondent pas à ce que l'API accepte |
| `TIMEOUT` | Pas de réponse en `timeoutMs`, 2 secondes par défaut |
| `NETWORK_ERROR` | L'API est injoignable |
| `SERVER_ERROR` | L'API a échoué |
| `INVALID_RESPONSE` | La réponse est illisible |
| `DELIVERY_FAILED` | `sendAd()` seulement : Discord a refusé le message |

[Result et codes d'erreur]({{ '/fr/reference/result/' | relative_url }}) donne la liste complète, avec le statut HTTP derrière chaque code.

## Une seule vérification pour tous les cas

```ts
const result = await sendAd(discorads, interaction);
if (!result.success) return;
```

> Journalisez `result.error.code` pendant le développement. En production, un résultat sans pub ne demande rien à votre bot.
{: .tip}
