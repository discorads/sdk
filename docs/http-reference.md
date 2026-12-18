---
ref: http-reference
permalink: /http-reference/
title: HTTP API
description: The routes behind the SDK, for bots written in another language.
---

## Basics

- Base address: `https://api.discorads.com`
- Authentication: `Authorization: Bearer <your key>`
- Bodies and answers are JSON.

> These routes open with the private beta. Until then they answer nothing.
{: .warning}

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/sdk/v1/me` | Application and mode of the key |
| `GET` | `/sdk/v1/guilds/:guildId` | Read whether ads are on |
| `DELETE` | `/sdk/v1/guilds/:guildId` | Turn ads off |
| `PUT` | `/sdk/v1/guilds/:guildId` | Turn ads back on |
| `POST` | `/sdk/v1/guilds/:guildId/ads` | Ask for an ad |
| `GET` | `/sdk/v1/ads?status=ended` | List the ended ads of the servers of some shards |
| `PATCH` | `/sdk/v1/ads/:adId` | Report the state of an ad: posted, its message deleted, or impossible to delete |

## Ask for an ad

```http
POST /sdk/v1/guilds/123456789012345678/ads
Authorization: Bearer da_test_xxx
Content-Type: application/json

{
  "locale": "fr",
  "name": "Quiz Night",
  "description": "Trivia every Friday",
  "memberCount": 1234
}
```

Every field of the body is optional, and the body itself can be left out. Any other field is refused with a `400`.

| Field | Type | Limit |
| --- | --- | --- |
| `locale` | string | 16 characters |
| `name` | string | 100 characters |
| `description` | string or `null` | 1000 characters |
| `memberCount` | integer | 0 or more |

An ad is available:

```json
{
  "ad": {
    "id": "ad_8f2c",
    "sandbox": false,
    "message": { "embeds": [], "components": [] },
    "endsAt": "2026-12-17T11:00:00.000Z"
  },
  "retryAfterSeconds": 60,
  "endedAds": [
    { "id": "ad_71d0", "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
  ]
}
```

No ad, which is still a `200`:

```json
{ "ad": null, "reason": "COOLDOWN_ACTIVE", "retryAfterSeconds": 42 }
```

`retryAfterSeconds` is how long to wait before asking again for this server: up to 60 seconds after an ad, 15 seconds when there is none to show (`NO_FILL`).

`endsAt` is when the ad ends; the sandbox ad has none. `endedAds` lists the ads of your bot that ended on this server and whose message was not reported deleted yet, at most 20 per answer. Both come with live keys only, and `endedAds` comes with or without an ad.

## Turn ads off and back on

`DELETE /sdk/v1/guilds/:guildId` answers `204`. `PUT /sdk/v1/guilds/:guildId` takes no body. Both can be repeated. `GET` and `PUT` answer the state of the server:

```json
{ "guildId": "123456789012345678", "enabled": false, "disabledAt": "2026-12-01T10:00:00.000Z" }
```

A server DiscorAds has never seen answers `200` with `"enabled": true` and `"disabledAt": null`.

## Report the state of an ad

`PATCH /sdk/v1/ads/:adId` takes the new state of the ad in `status`. It answers `204` and can be repeated.

| `status` | When |
| --- | --- |
| `delivered` | The ad is posted, with `messageId` and `channelId` |
| `removed` | The message of an ended ad is deleted, or someone already deleted it |
| `removal_failed` | Discord refuses to delete it (`401`, `403`: the bot lost access to the channel or left the server) |

```http
PATCH /sdk/v1/ads/ad_8f2c

{ "status": "delivered", "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
```

```http
PATCH /sdk/v1/ads/ad_71d0

{ "status": "removed" }
```

A `removed` or `removal_failed` ad leaves both lists of ended ads. After `removal_failed`, do not retry the deletion: Discord blocks a bot that sends too many refused requests. An ad that can no longer take the state answers `409`: `delivered` after it was cancelled for want of a confirmation, `removed` or `removal_failed` while it still runs, or one after the other.

## List the ended ads

Lists the ended ads whose message is still on Discord, without waiting for an ad request on their server. Call it each minute, from each process of your bot.

```http
GET /sdk/v1/ads?status=ended&shards=0,1&shardCount=16
```

| Query | Description |
| --- | --- |
| `status` | `ended`, required |
| `shards` | The shards this process holds, separated by commas, each below `shardCount` |
| `shardCount` | The number of shards of the bot |

Send `shards` and `shardCount` both or neither; without them, every server of your application is listed. The shard of a server is `(guild_id >> 22) % shardCount`, the formula of Discord.

```json
{
  "ads": [
    { "id": "ad_6a1f", "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
  ],
  "retryAfterSeconds": 60
}
```

At most 300 ads a minute are listed for the whole bot, shared between its processes in proportion to their shards. Spread the deletions over `retryAfterSeconds`, then ask again. A test key always gets an empty list.

## Error statuses

| Status | Meaning |
| --- | --- |
| `400` | The request is malformed |
| `401` | The key is missing or wrong |
| `403` | The application was turned off |
| `404` | Unknown ad |
| `409` | The ad can no longer take the state reported |
| `429` | Too many calls; read the `Retry-After` header |
