---
ref: types
permalink: /reference/types/
title: Types
description: The objects the SDK returns and accepts, property by property.
---

```ts
import type {
  Ad, AdDelivery, AdMessage, Application, ApplicationMode,
  EndedAd, Guild, GuildContext, RequestAdOptions,
} from '@discorads/sdk';
```

## Ad

An ad to post, returned by `requestAd()`.

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the ad |
| `message` | `AdMessage` | The Discord message to post, unchanged |
| `sandbox` | `boolean` | `true` for the sample ad of a test key: no click is paid |
| `endsAt` | `string | undefined` | When the ad ends, as an ISO 8601 date. Live keys only |

| Method | Returns | Description |
| --- | --- | --- |
| `confirm(delivery: AdDelivery)` | `Promise<Result<void>>` | Reports where the message was posted. Calls `POST /sdk/v1/ads/:adId/delivered`, repeated once on failure. Confirming twice changes nothing |

An ad not confirmed within two minutes is cancelled and its budget goes back to the advertiser.

## AdMessage

A Discord message payload, ready for `interaction.followUp()` or `channel.send()`.

| Property | Type | Description |
| --- | --- | --- |
| `embeds` | `Record<string, unknown>[]` | The embeds, with the **Sponsored** label |
| `components` | `Record<string, unknown>[]` | The components, with the tracked button |

> Post the message as it is. The label and the tracked button are part of it, and an application that removes the label is turned off.
{: .warning}

## AdDelivery

Where a message was posted. Passed to `Ad.confirm()`, returned by `sendAd()`.

| Property | Type | Description |
| --- | --- | --- |
| `messageId` | `string` | Identifier of the message |
| `channelId` | `string` | Identifier of the channel |

## EndedAd

A posted ad that ended, returned by `takeEndedAds()`. Extends `AdDelivery`: `messageId` and `channelId` locate the message to delete.

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the ad |
| `messageId` | `string` | Identifier of the message to delete |
| `channelId` | `string` | Identifier of its channel |

| Method | Returns | Description |
| --- | --- | --- |
| `confirmRemoved()` | `Promise<Result<void>>` | Reports the message deleted. Calls `POST /sdk/v1/ads/:adId/removed`, repeated once on failure. Reporting twice changes nothing |

## Guild

The state of the off switch of a server, returned by `get()` and `enable()`.

| Property | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifier of the server |
| `enabled` | `boolean` | Whether sponsored messages are on |
| `disabledAt` | `string | null` | When an administrator turned them off, as an ISO 8601 date; `null` while they are on |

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

The options of `requestAd()`: a `GuildContext`, plus a property that stays in the SDK.

| Property | Type | Description |
| --- | --- | --- |
| `nsfw` | `boolean` | `true` in an age-restricted channel: `requestAd()` fails with `CHANNEL_NOT_ELIGIBLE` without calling the API |

## Application

The application an API key belongs to, returned by `me()`.

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the application |
| `name` | `string` | Name of the application |
| `mode` | `ApplicationMode` | `'test'` or `'live'` |

## ApplicationMode

```ts
type ApplicationMode = 'live' | 'test';
```

`'test'` for a key that starts with `da_test_` and returns sample ads, `'live'` for a key that starts with `da_live_` and returns real ads.
