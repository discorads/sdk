---
ref: show-an-ad
permalink: /show-an-ad/
title: Show an ad
description: Request an ad, post it, confirm it, then delete its message once it has ended. This page goes through each call of the core client.
---

`sendAd()` from `@discorads/sdk/discordjs` chains these calls for discord.js. This page describes them one by one, for another library or when you need control over each step.

## Request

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

Request the ad **after** your bot has answered: the member gets the answer first, and the ad never delays it.

`ads.request()` sends the server context to DiscorAds, which uses it to recognise the server. `nsfw` stays in the SDK: in an age-restricted channel the call fails with `CHANNEL_NOT_ELIGIBLE` without a request. See [Servers and their off switch]({{ '/server-off-switch/' | relative_url }}).

## Post

`result.data.message` is a Discord message payload with `embeds` and `components`. Pass it as is:

```ts
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
```

Outside an interaction, `channel.send(result.data.message)` takes the same payload.

> Post the message unchanged and as its own message. The **Sponsored** label and the tracked button are part of it.
{: .warning}

## Public or ephemeral

By default an ad is public: the whole channel sees it. After an interaction, you can show it only to the member who used your bot. With `sendAd()`, whatever the interaction (slash command, context menu, button, select menu or modal):

```ts
await sendAd(discorads, interaction, { ephemeral: true });
```

With the core client, add the flag when you post. The rest of the message stays unchanged:

```ts
import { MessageFlags } from 'discord.js';

const sent = await interaction.followUp({ ...result.data.message, flags: MessageFlags.Ephemeral });
```

Choose it when your bot answers in private, so that a private command does not post an ad for the whole channel. Before you do:

- One member sees the ad instead of the whole channel, so it can get fewer clicks, and only clicks are paid.
- It counts like any other ad: the server waits as long before the next one.
- It is confirmed the same way.
- Discord only offers ephemeral messages after an interaction: `channel.send()` always posts a public message.
- It leaves the screen when the member dismisses it or restarts Discord. Once it has ended it is listed like any other, and a message Discord no longer finds counts as deleted.

> After `deferReply()`, send your answer with `editReply()` before the ad. Until then, Discord puts the first follow-up in place of the pending answer and ignores its flag.
{: .warning}

## Confirm

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

Confirming tells DiscorAds the ad is on screen, and where. An ad not confirmed within two minutes is cancelled and its budget goes back to the advertiser. Confirming twice changes nothing. `confirm()` is repeated once after a network error, a timeout or a `5xx` answer.

## Delete the ads that ended

An ad runs until `result.data.endsAt`. Once it has ended, its clicks are no longer paid and its message should leave the channel.

With a live key, each answer to `ads.request()` lists the ads of your bot that ended on that server and whose message was not reported deleted, even when there is no new ad to post. The client keeps them per server; `ads.takeEnded(guildId)` hands each one out once. Delete the message, then report it with `confirmRemoved()`. With discord.js:

```ts
const GONE = [10003, 10008]; // Unknown Channel, Unknown Message

const result = await discorads.ads.request(guildId);

const guild = await client.guilds.fetch(guildId);
for (const ended of discorads.ads.takeEnded(guildId)) {
  const deleted = await guild.channels
    .fetch(ended.channelId)
    .then((channel) => (channel?.isTextBased() ? channel.messages.delete(ended.messageId) : undefined))
    .then(() => true, (error) => GONE.includes(error.code));
  if (deleted) {
    await ended.confirmRemoved();
  }
}
```

- A message, or a channel, that someone already deleted counts as deleted: report it.
- An ad you do not report is listed again in a later answer, so a message you could not delete comes back.
- Reporting twice changes nothing.

Delete through the client of your bot, not through the interaction: the token of an interaction expires after 15 minutes, and an ad usually runs longer. `guild.channels.fetch()` reads the channel from the cache of discord.js when it is there. Your bot deletes its own message, so it needs to see the channel, not **Manage Messages**.

This only deletes a message when a member uses your bot again on its server, which may be hours later. To delete it without waiting, call [`ads.listEnded()`]({{ '/reference/ads/' | relative_url }}#listended) every minute from each process of your bot: it lists the ended ads of every server, or of the shards you pass.

With discord.js, `initialize()` from `@discorads/sdk/discordjs` does all of this for you, in the background, and `sendAd()` deletes the ads listed with its request.

## Pace

{% include pace-example.html %}

You do not need to count: call `ads.request()` after every answer. The API answers with the time to wait before the next ad on that server, `retryAfterSeconds`, and until it is over the client answers from memory, without calling the API.

A server does not get the same ad twice within 10 minutes. When no other ad matches, the answer is `NO_FILL`, with a wait of 15 seconds.
