---
ref: types
permalink: /fr/reference/types/
title: Types
description: Les objets que le SDK renvoie et accepte, propriété par propriété.
---

```ts
import type {
  Ad, AdDelivery, AdMessage, Application, ApplicationMode,
  EndedAd, Guild, GuildContext, RequestAdOptions,
} from '@discorads/sdk';
```

## Ad

Une pub à poster, renvoyée par `requestAd()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de la pub |
| `message` | `AdMessage` | Le message Discord à poster, sans le modifier |
| `sandbox` | `boolean` | `true` pour la pub d'exemple d'une clé de test : aucun clic n'est payé |
| `endsAt` | `string | undefined` | Fin de la pub, en date ISO 8601. Clés live seulement |

| Méthode | Renvoie | Description |
| --- | --- | --- |
| `confirm(delivery: AdDelivery)` | `Promise<Result<void>>` | Indique où le message a été posté. Appelle `POST /sdk/v1/ads/:adId/delivered`, répété une fois en cas d'échec. Confirmer deux fois ne change rien |

Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur.

## AdMessage

Un message Discord, prêt pour `interaction.followUp()` ou `channel.send()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `embeds` | `Record<string, unknown>[]` | Les embeds, avec la mention **Sponsorisé** |
| `components` | `Record<string, unknown>[]` | Les composants, avec le bouton suivi |

> Postez le message tel quel. La mention et le bouton suivi en font partie, et une application qui retire la mention est désactivée.
{: .warning}

## AdDelivery

L'endroit où un message a été posté. Passé à `Ad.confirm()`, renvoyé par `sendAd()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `messageId` | `string` | Identifiant du message |
| `channelId` | `string` | Identifiant du salon |

## EndedAd

Une pub postée et terminée, renvoyée par `takeEndedAds()`. Étend `AdDelivery` : `messageId` et `channelId` désignent le message à supprimer.

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de la pub |
| `messageId` | `string` | Identifiant du message à supprimer |
| `channelId` | `string` | Identifiant de son salon |

| Méthode | Renvoie | Description |
| --- | --- | --- |
| `confirmRemoved()` | `Promise<Result<void>>` | Signale le message supprimé. Appelle `POST /sdk/v1/ads/:adId/removed`, répété une fois en cas d'échec. Signaler deux fois ne change rien |

## Guild

L'état de l'interrupteur d'un serveur, renvoyé par `get()` et `enable()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifiant du serveur |
| `enabled` | `boolean` | Si les messages sponsorisés sont activés |
| `disabledAt` | `string | null` | Quand un administrateur les a désactivés, en date ISO 8601 ; `null` tant qu'ils sont activés |

## GuildContext

Ce que votre bot sait d'un serveur, envoyé avec chaque demande de pub pour que DiscorAds le reconnaisse. Chaque propriété est facultative.

| Propriété | Type | Limite | Depuis discord.js |
| --- | --- | --- | --- |
| `locale` | `string` | 16 caractères | `interaction.guildLocale` |
| `name` | `string` | 100 caractères | `guild.name` |
| `description` | `string | null` | 1000 caractères | `guild.description` |
| `memberCount` | `number` | — | `guild.memberCount` |

Les textes plus longs sont coupés par le SDK avant l'envoi.

## RequestAdOptions

Les options de `requestAd()` : un `GuildContext`, plus une propriété qui reste dans le SDK.

| Propriété | Type | Description |
| --- | --- | --- |
| `nsfw` | `boolean` | `true` dans un salon réservé aux adultes : `requestAd()` échoue avec `CHANNEL_NOT_ELIGIBLE` sans appeler l'API |

## Application

L'application à laquelle appartient une clé d'API, renvoyée par `me()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de l'application |
| `name` | `string` | Nom de l'application |
| `mode` | `ApplicationMode` | `'test'` ou `'live'` |

## ApplicationMode

```ts
type ApplicationMode = 'live' | 'test';
```

`'test'` pour une clé qui commence par `da_test_` et renvoie des pubs d'exemple, `'live'` pour une clé qui commence par `da_live_` et renvoie de vraies pubs.
