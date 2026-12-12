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
| `GET` | `/sdk/v1/tags` | Topics an administrator can pick |
| `PUT` | `/sdk/v1/guilds/:guildId` | Turn ads on or update settings |
| `GET` | `/sdk/v1/guilds/:guildId` | Read the settings |
| `DELETE` | `/sdk/v1/guilds/:guildId` | Turn ads off |
| `POST` | `/sdk/v1/guilds/:guildId/ads` | Ask for an ad |
| `POST` | `/sdk/v1/ads/:adId/delivered` | Confirm an ad was posted |

## Ask for an ad

```http
POST /sdk/v1/guilds/123456789012345678/ads
Authorization: Bearer da_test_xxx
Content-Type: application/json

{}
```

An ad is available:

```json
{
  "ad": {
    "id": "ad_8f2c",
    "sandbox": false,
    "message": { "embeds": [], "components": [] }
  },
  "retryAfterSeconds": 1800
}
```

No ad, which is still a `200`:

```json
{ "ad": null, "reason": "COOLDOWN_ACTIVE", "retryAfterSeconds": 1140 }
```

## Confirm

```http
POST /sdk/v1/ads/ad_8f2c/delivered

{ "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
```

## Error statuses

| Status | Meaning |
| --- | --- |
| `400` | The request is malformed |
| `401` | The key is missing or wrong |
| `403` | The application was turned off |
| `404` | Unknown server or ad |
| `429` | Too many calls; read the `Retry-After` header |
