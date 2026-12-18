---
ref: types
permalink: /fr/reference/types/
title: Types
description: Les objets que le SDK renvoie et accepte, propriété par propriété.
---

```ts
import type {
  Ad, AdActionRow, AdDelivery, AdEmbed, AdLinkButton, AdMessage,
  Application, ApplicationMode, EndedAd, EndedAds, Guild, GuildContext,
  RequestAdOptions, Shards,
} from '@discorads/sdk';
```

## Ad

Une pub à poster, renvoyée par `ads.request()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de la pub |
| `message` | `AdMessage` | Le message Discord à poster, sans le modifier |
| `sandbox` | `boolean` | `true` pour la pub d'exemple d'une clé de test : aucun clic n'est payé |
| `endsAt` | `string | undefined` | Fin de la pub, en date ISO 8601. Clés live seulement |

| Méthode | Renvoie | Description |
| --- | --- | --- |
| `confirm(delivery: AdDelivery)` | `Promise<Result<void>>` | Indique où le message a été posté. Appelle `PATCH /sdk/v1/ads/:adId` avec l'état `delivered`, répété une fois en cas d'échec. Confirmer deux fois ne change rien |

Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur.

## AdMessage

Un message Discord, dans la forme de l'API Discord. Son type est accepté tel quel par `interaction.reply()`, `followUp()`, `editReply()` et `channel.send()` de discord.js, sans conversion.

| Propriété | Type | Description |
| --- | --- | --- |
| `embeds` | `AdEmbed[]` | Les embeds, avec la mention **Sponsorisé** |
| `components` | `AdActionRow[]` | Les rangées de boutons-liens, avec le bouton suivi |

Le SDK vérifie cette forme à la réponse de l'API. Une réponse qui ne la respecte pas échoue avec `INVALID_RESPONSE` : le message n'arrive jamais à moitié construit chez Discord.

### AdEmbed

Un embed, avec les noms de propriétés de l'API Discord. Toutes les propriétés sont facultatives.

| Propriété | Type |
| --- | --- |
| `title`, `description`, `url`, `timestamp` | `string` |
| `color` | `number` |
| `author` | `{ name: string; url?: string; icon_url?: string }` |
| `fields` | `{ name: string; value: string; inline?: boolean }[]` |
| `image`, `thumbnail` | `{ url: string }` |
| `footer` | `{ text: string; icon_url?: string }` |

### AdActionRow et AdLinkButton

| Type | Forme |
| --- | --- |
| `AdActionRow` | `{ type: 1; components: AdLinkButton[] }` |
| `AdLinkButton` | `{ type: 2; style: 5; label?: string; url: string }` |

`1` est une rangée d'actions, `2` un bouton, `5` le style lien : les valeurs de `ComponentType.ActionRow`, `ComponentType.Button` et `ButtonStyle.Link` dans discord.js.

> Postez le message tel quel. La mention et le bouton suivi en font partie, et une application qui retire la mention est désactivée.
{: .warning}

## AdDelivery

L'endroit où un message a été posté. Passé à `Ad.confirm()`, renvoyé par `sendAd()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `messageId` | `string` | Identifiant du message |
| `channelId` | `string` | Identifiant du salon |

## EndedAd

Une pub postée et terminée, renvoyée par `ads.takeEnded()` et `ads.listEnded()`. Étend `AdDelivery` : `messageId` et `channelId` désignent le message à supprimer.

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de la pub |
| `messageId` | `string` | Identifiant du message à supprimer |
| `channelId` | `string` | Identifiant de son salon |

| Méthode | Renvoie | Description |
| --- | --- | --- |
| `confirmRemoved()` | `Promise<Result<void>>` | Signale le message supprimé. Appelle `PATCH /sdk/v1/ads/:adId` avec l'état `removed`, répété une fois en cas d'échec. Signaler deux fois ne change rien |
| `reportRemovalFailed()` | `Promise<Result<void>>` | Signale que Discord refuse de supprimer le message, pour qu'il ne soit plus listé. Appelle `PATCH /sdk/v1/ads/:adId` avec l'état `removal_failed`, répété une fois en cas d'échec. Signaler deux fois ne change rien |

## EndedAds

Les pubs terminées de certains serveurs, renvoyées par `ads.listEnded()`.

| Propriété | Type | Description |
| --- | --- | --- |
| `ads` | `EndedAd[]` | Les pubs terminées dont le message est encore sur Discord |
| `retryAfterSeconds` | `number` | Secondes avant de redemander |

## Shards

Les shards que tient un processus de votre bot, parmi tous les shards du bot.

| Propriété | Type | Description |
| --- | --- | --- |
| `ids` | `readonly number[]` | Les shards du processus, comme `client.shard.ids` |
| `count` | `number` | Le nombre de shards du bot, comme `client.shard.count` |

## Guild

L'état de l'interrupteur d'un serveur, renvoyé par `guilds.get()` et `guilds.enable()`.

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

Les options de `ads.request()` : un `GuildContext`, plus une propriété qui reste dans le SDK.

| Propriété | Type | Description |
| --- | --- | --- |
| `nsfw` | `boolean` | `true` dans un salon réservé aux adultes : `ads.request()` échoue avec `CHANNEL_NOT_ELIGIBLE` sans appeler l'API |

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
