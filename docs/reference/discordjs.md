---
ref: discordjs
permalink: /reference/discordjs/
title: discord.js adapter
description: Helpers that connect the SDK to a discord.js client. They use the public client, the way your bot does.
---

```ts
import {
  initialize, sendAd, handleInteraction, discoradsCommand,
  type InitializeOptions, type CommandRegistration,
} from '@discorads/sdk/discordjs';
```

The adapter requires discord.js 14.22 or later, declared as an optional peer dependency. It imports discord.js for its types only.

## initialize()

```ts
initialize(discorads: DiscorAdsClient, client: Client, options?: InitializeOptions): void
```

Binds the SDK to a discord.js client. Call it once, before or after `client.login()`.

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
| `shards` | [`Shards`]({{ '/reference/types/' | relative_url }}#shards) | `client.shard` | The shards this process holds, when `client.shard` does not give them, such as with clusters |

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

## sendAd()

```ts
sendAd(discorads: DiscorAdsClient, interaction: RepliableInteraction): Promise<Result<AdDelivery>>
```

Requests an ad for the server of an answered interaction, posts it as a follow-up, and confirms it.

| Parameter | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Your DiscorAds client |
| `interaction` | `RepliableInteraction` | An interaction your bot has already replied to or deferred |

The call runs in this order:

1. Outside a server, it fails with `CHANNEL_NOT_ELIGIBLE`.
2. It calls `ads.request()` with `nsfw` read from the channel, and the server context read from the interaction: `guildLocale`, and the name, description and member count when discord.js has the server in its cache.
3. It starts deleting the ended ads returned by `ads.takeEnded()`, in the background and one at a time, as [`initialize()` does](#ended-ads-in-the-background): a deleted message is reported with `confirmRemoved()`, a refused one with `reportRemovalFailed()`, and any other failure is left for a later list. It never makes `sendAd()` fail.
4. Without an ad, it returns the reason.
5. It posts `ad.message` with `interaction.followUp()`. If Discord refuses, it fails with `DELIVERY_FAILED`.
6. It confirms the ad with the identifiers of the posted message, and returns them.
{: .steps}

If the confirmation fails, the message is already posted and the result carries the code of the confirmation.

```ts
await interaction.reply(answer);
const result = await sendAd(discorads, interaction);
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`AdDelivery`]({{ '/reference/types/' | relative_url }}#addelivery).

## handleInteraction()

```ts
handleInteraction(discorads: DiscorAdsClient, interaction: Interaction): Promise<Result<boolean>>
```

Answers `/discorads`. `initialize()` calls it for you; call it yourself only if you route interactions without `initialize()`.

| Result | Meaning |
| --- | --- |
| `{ success: true, data: true }` | The interaction was `/discorads` on a server, and it was answered |
| `{ success: true, data: false }` | Any other interaction: nothing was done |
| `{ success: false }` with `DELIVERY_FAILED` | Discord refused the answer |

The answer is a card in Components V2, visible to the member alone, in English or in French depending on the locale of the member.

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  const handled = await handleInteraction(discorads, interaction);
  if (handled.success && handled.data) return;
  // your own commands
});
```

## discoradsCommand

```ts
const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody
```

The `/discorads` command, as sent to Discord. Use it when your bot registers its commands itself.

| Field | Value |
| --- | --- |
| `name` | `discorads` |
| `default_member_permissions` | `'32'`: **Manage Server** |
| `contexts` | `[0]`: servers only |
| `integration_types` | `[0]`: servers that installed the bot |
| Subcommands | `status`, `enable`, `disable` |
| Localizations | Descriptions in English and French |

Server administrators can grant the command to other roles in **Server Settings → Integrations**.
