---
ref: guild-client
permalink: /reference/guild-client/
title: GuildClient
description: The operations of one Discord server, its off switch, its ads, and the memory the SDK keeps for it.
---

```ts
import type { GuildClient } from '@discorads/sdk';

const guild: GuildClient = discorads.guild(guildId);
```

`GuildClient` is not constructed directly: [`DiscorAdsClient.guild()`]({{ '/reference/discorads-client/' | relative_url }}#guild) returns it, one instance per server. Each instance keeps two things in memory:

- **The wait**: the reason and the time until which the API asked not to request an ad again for this server.
- **The ended ads**: the ads the API listed as ended in its answers to `requestAd()`, until `takeEndedAds()` hands them out.

## requestAd()

```ts
requestAd(options?: RequestAdOptions): Promise<Result<Ad>>
```

Asks for an ad to post on the server, sending what your bot knows about it.

| Parameter | Type | Description |
| --- | --- | --- |
| `options.nsfw` | `boolean` | `true` in an age-restricted channel. Stays in the SDK: the request is not sent |
| `options.locale` | `string` | Locale of the server, such as `interaction.guildLocale`. Cut to 16 characters |
| `options.name` | `string` | Name of the server. Cut to 100 characters |
| `options.description` | `string | null` | Description of the server. Cut to 1000 characters |
| `options.memberCount` | `number` | Number of members of the server |

Every option is optional. DiscorAds recognises the server from its context, so pass what discord.js has in its cache. See [What the SDK sends about a server]({{ '/server-off-switch/' | relative_url }}#what-the-sdk-sends-about-a-server).

The call runs in this order:

1. With `nsfw: true`, it fails with `CHANNEL_NOT_ELIGIBLE`, without a request.
2. While a wait is running for the server, it fails with the reason of the wait and the seconds left in `retryAfterSeconds`, without a request.
3. Otherwise it sends `POST /sdk/v1/guilds/:guildId/ads`. It keeps the ended ads listed in the answer and the wait the answer sets, then returns the ad or the reason there is none.
{: .steps}

- **Repeated once:** never. A second attempt could reserve a second ad.
- **Fails with:** a [reason there is no ad]({{ '/no-ad/' | relative_url }}) (`COOLDOWN_ACTIVE`, `NO_FILL`, `GUILD_NOT_ENABLED`, `CHANNEL_NOT_ELIGIBLE`), or one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

```ts
const { channel, guild } = interaction;

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`Ad`]({{ '/reference/types/' | relative_url }}#ad). Post `ad.message`, then call `ad.confirm()` with where it went.

## takeEndedAds()

```ts
takeEndedAds(): EndedAd[]
```

Returns the ended ads whose message your bot should delete, and forgets them: each ad is handed out once. The call is synchronous and sends no request.

The list fills from the answers to `requestAd()`, whether they carry an ad or not, and only with a live key. An ad you take but do not report with `confirmRemoved()` is listed again by the API in a later answer, so a message you could not delete comes back.

```ts
for (const ended of discorads.guild(guildId).takeEndedAds()) {
  await deleteMessage(ended.channelId, ended.messageId);
  await ended.confirmRemoved();
}
```

Returns an array of [`EndedAd`]({{ '/reference/types/' | relative_url }}#endedad), empty when there is nothing to delete.

## get()

```ts
get(): Promise<Result<Guild>>
```

Reads whether sponsored messages are on for the server, and since when they are off.

- **Route:** `GET /sdk/v1/guilds/:guildId`
- **Repeated once:** yes.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

A server DiscorAds has never seen reads as on: `{ enabled: true, disabledAt: null }`. Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`Guild`]({{ '/reference/types/' | relative_url }}#guild).

## disable()

```ts
disable(): Promise<Result<void>>
```

Turns sponsored messages off for the server. From then on, the API answers `requestAd()` for this server with `GUILD_NOT_ENABLED`.

- **Route:** `DELETE /sdk/v1/guilds/:guildId`
- **Repeated once:** yes. Turning off a server that is already off changes nothing.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

## enable()

```ts
enable(): Promise<Result<Guild>>
```

Turns sponsored messages back on for the server, and clears the wait the SDK kept for it, so the next `requestAd()` reaches the API.

- **Route:** `PUT /sdk/v1/guilds/:guildId`
- **Repeated once:** yes. Turning on a server that is already on changes nothing.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of the new state, a [`Guild`]({{ '/reference/types/' | relative_url }}#guild).

> The off switch of a server is separate for test and live keys. See [Sandbox]({{ '/sandbox/' | relative_url }}).
{: .note}
