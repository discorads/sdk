---
ref: ad
permalink: /reference/ad/
redirect_from: /reference/types/
title: Ad
description: An ad to post, returned by ads.request().
---

```ts
import type {
  Ad, AdActionRow, AdDelivery, AdEmbed, AdLinkButton, AdMessage,
  EndedAd, EndedAds, GuildContext, RequestAdOptions, Shards,
} from '@discorads/sdk';
```

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the ad |
| `message` | `AdMessage` | The Discord message to post, unchanged |
| `sandbox` | `boolean` | `true` for the sample ad of a test key: no click is paid |
| `endsAt` | `string | undefined` | When the ad ends, as an ISO 8601 date. Live keys only |

| Method | Returns | Description |
| --- | --- | --- |
| `confirm(delivery: AdDelivery)` | `Promise<Result<void>>` | Reports where the message was posted. Calls `PATCH /sdk/v1/ads/:adId` with the status `delivered`, repeated once on failure. Confirming twice changes nothing |

An ad not confirmed within two minutes is cancelled and its budget goes back to the advertiser.

## AdMessage

A Discord message payload, in the shape of the Discord API. Its type is accepted as it is by `interaction.reply()`, `followUp()`, `editReply()` and `channel.send()` of discord.js, with no cast.

| Property | Type | Description |
| --- | --- | --- |
| `embeds` | `AdEmbed[]` | The embeds, with the **Sponsored** label |
| `components` | `AdActionRow[]` | The rows of link buttons, with the tracked button |

The SDK checks this shape when the API answers. An answer that does not match it fails with `INVALID_RESPONSE`, so the message never reaches Discord half-built.

### AdEmbed

An embed, with the property names of the Discord API. Every property is optional.

| Property | Type |
| --- | --- |
| `title`, `description`, `url`, `timestamp` | `string` |
| `color` | `number` |
| `author` | `{ name: string; url?: string; icon_url?: string }` |
| `fields` | `{ name: string; value: string; inline?: boolean }[]` |
| `image`, `thumbnail` | `{ url: string }` |
| `footer` | `{ text: string; icon_url?: string }` |

### AdActionRow and AdLinkButton

| Type | Shape |
| --- | --- |
| `AdActionRow` | `{ type: 1; components: AdLinkButton[] }` |
| `AdLinkButton` | `{ type: 2; style: 5; label?: string; url: string }` |

`1` is an action row, `2` a button, `5` the link style: the values of `ComponentType.ActionRow`, `ComponentType.Button` and `ButtonStyle.Link` in discord.js.

> Post the message as it is. The label and the tracked button are part of it, and an application that removes the label is turned off.
{: .warning}

## AdDelivery

Where a message was posted. Passed to `Ad.confirm()`, returned by `sendAd()`.

| Property | Type | Description |
| --- | --- | --- |
| `messageId` | `string` | Identifier of the message |
| `channelId` | `string` | Identifier of the channel |

## EndedAd

A posted ad that ended, returned by `ads.takeEnded()` and `ads.listEnded()`. Extends `AdDelivery`: `messageId` and `channelId` locate the message to delete.

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the ad |
| `messageId` | `string` | Identifier of the message to delete |
| `channelId` | `string` | Identifier of its channel |

| Method | Returns | Description |
| --- | --- | --- |
| `confirmRemoved()` | `Promise<Result<void>>` | Reports the message deleted. Calls `PATCH /sdk/v1/ads/:adId` with the status `removed`, repeated once on failure. Reporting twice changes nothing |
| `reportRemovalFailed()` | `Promise<Result<void>>` | Reports that Discord refuses to delete the message, so that it is no longer listed. Calls `PATCH /sdk/v1/ads/:adId` with the status `removal_failed`, repeated once on failure. Reporting twice changes nothing |

## EndedAds

The ended ads of some servers, returned by `ads.listEnded()`.

| Property | Type | Description |
| --- | --- | --- |
| `ads` | `EndedAd[]` | The ended ads whose message is still on Discord |
| `retryAfterSeconds` | `number` | Seconds before asking again |

## Shards

The shards one process of your bot holds, out of all the shards of the bot.

| Property | Type | Description |
| --- | --- | --- |
| `ids` | `readonly number[]` | The shards of the process, such as `client.shard.ids` |
| `count` | `number` | The number of shards of the bot, such as `client.shard.count` |

## GuildContext

What your bot knows about a server, sent with each ad request so DiscorAds can recognise it. Every property is optional.

| Property | Type | Limit | From discord.js |
| --- | --- | --- | --- |
| `locale` | `string` | 16 characters | `interaction.guildLocale` |
| `name` | `string` | 100 characters | `guild.name` |
| `description` | `string | null` | 1000 characters | `guild.description` |
| `memberCount` | `number` | — | `guild.memberCount` |

Longer texts are cut by the SDK before they are sent.

## RequestAdOptions

The options of `ads.request()`: a `GuildContext`, plus a property that stays in the SDK.

| Property | Type | Description |
| --- | --- | --- |
| `nsfw` | `boolean` | `true` in an age-restricted channel: `ads.request()` fails with `CHANNEL_NOT_ELIGIBLE` without calling the API |
