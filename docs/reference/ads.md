---
ref: ads
permalink: /reference/ads/
redirect_from: /reference/guild-client/
title: discorads.ads
description: Request an ad for a server, and take or list the ads that ended. Reached as discorads.ads.
---

```ts
const result = await discorads.ads.request(guildId, context);
const ended = discorads.ads.takeEnded(guildId);
```

`discorads.ads` is created by the [`DiscorAdsClient`]({{ '/reference/discorads-client/' | relative_url }}); you never construct it. Every call takes the identifier of the server it is about. For each server, it keeps two things in memory:

- **The wait**: the reason and the time until which the API asked not to request an ad again on this server.
- **The ended ads**: the ads the API listed as ended in its answers to `request()`, until `takeEnded()` hands them out.

## request()

```ts
request(guildId: string, options?: RequestAdOptions): Promise<Result<Ad>>
```

Asks for an ad to post on a server, sending what your bot knows about it.

| Parameter | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifier of the server, such as `interaction.guildId` |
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

const result = await discorads.ads.request(interaction.guildId, {
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`Ad`]({{ '/reference/types/' | relative_url }}#ad). Post `ad.message`, then call `ad.confirm()` with where it went.

## takeEnded()

```ts
takeEnded(guildId: string): EndedAd[]
```

Returns the ended ads of a server whose message your bot should delete, and forgets them: each ad is handed out once. The call is synchronous and sends no request.

The list fills from the answers to `request()` for that server, whether they carry an ad or not, and only with a live key. An ad you take but do not report with `confirmRemoved()` is listed again by the API in a later answer, so a message you could not delete comes back.

```ts
for (const ended of discorads.ads.takeEnded(guildId)) {
  if (await deleteMessage(ended.channelId, ended.messageId)) {
    await ended.confirmRemoved();
  }
}
```

Returns an array of [`EndedAd`]({{ '/reference/types/' | relative_url }}#endedad), empty when there is nothing to delete. [Show an ad]({{ '/show-an-ad/' | relative_url }}#delete-the-ads-that-ended) shows how to delete the message with discord.js.

## listEnded()

```ts
listEnded(shards?: Shards): Promise<Result<EndedAds>>
```

Lists the ended ads whose message is still on Discord, on every server of your bot or on the servers of some shards, without waiting for an ad request. With discord.js, `initialize()` calls it for you every minute; call it yourself only with another library, or with `removeEndedAds: false`.

| Parameter | Type | Description |
| --- | --- | --- |
| `shards` | [`Shards`]({{ '/reference/types/' | relative_url }}#shards) | The shards this process holds. Leave it out when the process holds every server |

It sends `GET /sdk/v1/ads?status=ended`, with `shards` and `shardCount` when you pass shards. DiscorAds finds the shard of each server with the formula of Discord, `(guild_id >> 22) % count`, and lists at most 300 ads a minute for the whole bot, shared between its processes in proportion to their shards.

- **Repeated once:** yes.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return). A test key always gets an empty list.

```ts
const listed = await discorads.ads.listEnded({ ids: [0, 1], count: 16 });
if (listed.success) {
  for (const ended of listed.data.ads) {
    const outcome = await deleteMessage(ended.channelId, ended.messageId);
    if (outcome === 'deleted') await ended.confirmRemoved();
    if (outcome === 'refused') await ended.reportRemovalFailed();
  }
}
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`EndedAds`]({{ '/reference/types/' | relative_url }}#endedads). Spread the deletions over `retryAfterSeconds`, then ask again. Report a deletion Discord refuses (`401`, `403`) with `reportRemovalFailed()`, and never retry it: Discord blocks a bot that sends too many refused requests.
