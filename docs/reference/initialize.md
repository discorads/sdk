---
ref: initialize
permalink: /reference/initialize/
redirect_from: /reference/discordjs/
title: initialize()
description: Binds the SDK to a discord.js client. Call it once, before or after client.login().
---

```ts
import { initialize, type InitializeOptions, type CommandRegistration } from '@discorads/sdk/discordjs';
```

The adapter requires discord.js 14.22 or later, declared as an optional peer dependency. It imports discord.js for its types only.

```ts
initialize(discorads: DiscorAdsClient, client: Client, options?: InitializeOptions): void
```

| Parameter | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Your DiscorAds client |
| `client` | `Client` | Your discord.js client |
| `options` | `InitializeOptions` | See below |

It does three things:

1. It listens to `interactionCreate` and answers `/discorads` with `handleInteraction()`. Other interactions are left to your listeners.
2. Once the client is ready, on `clientReady` or at once if it already is, it registers `/discorads` as a global command of your application. It fetches the commands of the application with their localizations and writes `/discorads` only when it is missing or differs from `discoradsCommand`. Your other commands are not touched.
3. Once the client is ready, it deletes the messages of the ads that ended, in the background: see [Ended ads in the background](#ended-ads-in-the-background).
{: .steps}

`initialize()` returns nothing: the registration finishes after the call, once the client is ready. Read its outcome with `onCommandRegistration`.

```ts
initialize(discorads, client, {
  onCommandRegistration: (result) => {
    if (!result.success) console.warn('DiscorAds:', result.error.message);
  },
});
```

## InitializeOptions

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `registerCommand` | `boolean` | `true` | `false` when your bot registers `discoradsCommand` itself. The command is still answered |
| `onCommandRegistration` | `(result: Result<CommandRegistration>) => void` | — | Called once the registration is done, with its outcome or `REGISTRATION_FAILED` |
| `removeEndedAds` | `boolean` | `true` | `false` to delete the messages of ended ads yourself, with [`ads.listEnded()`]({{ '/reference/ads/' | relative_url }}#listended) |
| `shards` | [`Shards`]({{ '/reference/ad/' | relative_url }}#shards) | `client.shard` | The shards this process holds, when `client.shard` does not give them, such as with clusters |

## Ended ads in the background

An ad ends at its `endsAt`, or earlier when its campaign runs out of budget or stops. Its message should then leave the channel, even if no member uses your bot on that server again.

Once the client is ready, `initialize()` asks DiscorAds for the ended ads of the servers this process holds, then again each time the API says to, every 60 seconds:

1. The first request waits a random time, up to a minute, so that the processes of a large bot do not all ask at once.
2. It sends the shards of the process: `client.shard.ids` and `client.shard.count` when a `ShardingManager` started it, the `shards` option otherwise. A process that holds every server sends none.
3. It deletes the messages one at a time, spread over the time before the next request, with the REST client of your bot. DiscorAds lists at most 300 ads a minute for the whole bot, shared between its processes, so the deletions use a small part of the 50 requests a second Discord allows a bot.
4. It reports each message deleted with `confirmRemoved()`. A message or a channel already gone counts as deleted.
5. When Discord refuses the deletion (`401` or `403`: the bot lost access to the channel or left the server), it reports the message with `reportRemovalFailed()`. DiscorAds stops listing it, and the bot never asks again: Discord blocks a bot that sends too many refused requests.
6. Any other failure, such as `429` or an error of Discord, reports nothing: the ad comes back in the next list.
{: .steps}

It stops once the client is no longer ready. With discord-hybrid-sharding, pass the shards of the cluster:

```ts
initialize(discorads, client, {
  shards: { ids: client.cluster.shardList, count: client.cluster.info.TOTAL_SHARDS },
});
```

## CommandRegistration

```ts
type CommandRegistration = 'created' | 'updated' | 'unchanged';
```

| Value | Meaning |
| --- | --- |
| `'created'` | `/discorads` was not registered: it was created |
| `'updated'` | A different version was registered: it was replaced |
| `'unchanged'` | The registered command matches the SDK: nothing was written |
