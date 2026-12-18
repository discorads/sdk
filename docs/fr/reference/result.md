---
ref: result
permalink: /fr/reference/result/
title: Result
description: Chaque appel se résout en un Result au lieu de lever une exception. En cas d'échec, son erreur porte l'un des codes de cette page.
---

```ts
import type { ErrorCode, NoAdReason, Result, SdkError } from '@discorads/sdk';
```

## Result

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };
```

Chaque appel asynchrone du SDK se résout en `Result`, et aucun n'est rejeté. Affinez-le sur `success` :

```ts
const result = await discorads.me();
if (!result.success) {
  return handle(result.error);
}
result.data; // Application
```

## SdkError

```ts
interface SdkError {
  code: ErrorCode;
  message: string;
  retryAfterSeconds?: number;
}
```

| Propriété | Type | Description |
| --- | --- | --- |
| `code` | `ErrorCode` | Pourquoi l'appel n'a pas abouti. Stable : branchez-vous dessus |
| `message` | `string` | Description en anglais, pour vos journaux. Sa formulation peut changer d'une version à l'autre |
| `retryAfterSeconds` | `number` | Secondes à attendre avant de réessayer, quand l'API ou le SDK le sait |

## Codes que tout appel peut renvoyer

| Code | Cause |
| --- | --- |
| `INVALID_API_KEY` | Aucune clé n'a été donnée au client, et rien n'a été envoyé ; ou l'API a répondu `401` |
| `APPLICATION_DISABLED` | Votre application a été désactivée : l'API a répondu `403` |
| `INVALID_REQUEST` | Les valeurs données ne correspondent pas à ce que l'API accepte, et rien n'a été envoyé ; ou l'API a répondu `400` |
| `NOT_FOUND` | L'API a répondu `404`, par exemple à `ad.confirm()` sur une pub jamais servie à votre application |
| `CONFLICT` | L'API a répondu `409` : la pub ne peut plus prendre cet état, par exemple `confirmRemoved()` sur une pub encore en cours |
| `RATE_LIMITED` | Trop d'appels : l'API a répondu `429` |
| `TIMEOUT` | Pas de réponse en `timeoutMs` |
| `NETWORK_ERROR` | L'API est injoignable |
| `SERVER_ERROR` | L'API a répondu avec un statut `5xx` |
| `INVALID_RESPONSE` | La réponse n'est pas du JSON, n'a pas la forme attendue, ou porte un statut inattendu |

Un code issu d'un statut HTTP porte `retryAfterSeconds` quand la réponse a un en-tête `Retry-After`, comme les réponses `429`.

## Raisons de l'absence de pub

`ads.request()` et `sendAd()` échouent avec l'un de ces codes quand la demande a abouti mais qu'aucune pub n'est affichée. Ce sont des issues normales : votre bot n'a rien à faire. Ils forment le type `NoAdReason`.

| Code | Cause | `retryAfterSeconds` |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | Une pub a été affichée sur ce serveur il y a moins d'une minute | Secondes avant la prochaine pub possible |
| `NO_FILL` | Aucune pub ne correspond à ce serveur pour l'instant | 15, fixé par l'API |
| `GUILD_NOT_ENABLED` | Un administrateur a désactivé les messages sponsorisés sur ce serveur | Quand l'API le fixe |
| `CHANNEL_NOT_ELIGIBLE` | Le salon est réservé aux adultes, ou l'interaction n'a pas eu lieu sur un serveur | — |

## Codes de l'adaptateur discord.js

| Code | Renvoyé par | Cause |
| --- | --- | --- |
| `DELIVERY_FAILED` | `sendAd()`, `handleInteraction()` | Discord a refusé le message, par exemple pour une permission manquante ou une interaction expirée |
| `REGISTRATION_FAILED` | `initialize()`, par `onCommandRegistration` | Discord a refusé de lire ou d'écrire la commande `/discorads` |

## Traiter les codes

`ErrorCode` est une union fermée de chaînes : TypeScript vérifie un `switch` sur lui.

```ts
const result = await discorads.ads.request(guildId);
if (!result.success) {
  switch (result.error.code) {
    case 'INVALID_API_KEY':
    case 'APPLICATION_DISABLED':
      logger.error(result.error.message);
      break;
    default:
      break;
  }
}
```

En production, les codes qui demandent une action de votre part désignent votre configuration : `INVALID_API_KEY`, `APPLICATION_DISABLED` et `REGISTRATION_FAILED`. Les autres se résolvent d'eux-mêmes.
