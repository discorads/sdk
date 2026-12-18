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

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Request the ad **after** your bot has answered: the member gets the answer first, and the ad never delays it.

`requestAd()` sends the server context to DiscorAds, which uses it to recognise the server. `nsfw` stays in the SDK: in an age-restricted channel the call fails with `CHANNEL_NOT_ELIGIBLE` without a request. See [Servers and their off switch]({{ '/server-off-switch/' | relative_url }}).

## Post

`result.data.message` is a Discord message payload with `embeds` and `components`. Pass it as is:

```ts
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
```

Outside an interaction, `channel.send(result.data.message)` takes the same payload.

> Post the message unchanged and as its own message. The **Sponsored** label and the tracked button are part of it.
{: .warning}

## Confirm

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

Confirming tells DiscorAds the ad is on screen, and where. An ad not confirmed within two minutes is cancelled and its budget goes back to the advertiser. Confirming twice changes nothing. `confirm()` is repeated once after a network error, a timeout or a `5xx` answer.

## Delete the ads that ended

An ad runs until `result.data.endsAt`. Once it has ended, its clicks are no longer paid and its message should leave the channel.

With a live key, each answer to `requestAd()` lists the ads of your bot that ended on that server and whose message was not reported deleted, even when there is no new ad to post. The `GuildClient` keeps them; `takeEndedAds()` hands each one out once. Delete the message, then report it with `confirmRemoved()`. With discord.js:

```ts
import { RESTJSONErrorCodes, Routes } from 'discord.js';

const guild = discorads.guild(guildId);
const result = await guild.requestAd();

const gone = [RESTJSONErrorCodes.UnknownMessage, RESTJSONErrorCodes.UnknownChannel];
for (const ended of guild.takeEndedAds()) {
  const deleted = await client.rest
    .delete(Routes.channelMessage(ended.channelId, ended.messageId))
    .then(() => true, (error) => gone.includes(error.code));
  if (deleted) {
    await ended.confirmRemoved();
  }
}
```

- A message, or a channel, that someone already deleted counts as deleted: report it.
- An ad you do not report is listed again in a later answer, so a message you could not delete comes back.
- Reporting twice changes nothing.

Delete with the token of the bot, through `client.rest`. The token of an interaction expires after 15 minutes, and an ad usually runs longer. Your bot deletes its own message, so it needs to see the channel, not **Manage Messages**.

## Pace

{% include pace-example.html %}

You do not need to count: call `requestAd()` after every answer. The API answers with the time to wait before the next ad on that server, `retryAfterSeconds`, and until it is over the `GuildClient` answers from memory, without calling the API.

A server does not get the same ad twice within 10 minutes. When no other ad matches, the answer is `NO_FILL`, with a wait of 15 seconds.
