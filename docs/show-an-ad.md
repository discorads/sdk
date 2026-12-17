---
ref: show-an-ad
permalink: /show-an-ad/
title: Show an ad
description: Request, post, confirm. Three calls, in that order.
---

## Request

```ts
const result = await discorads.guild(guildId).requestAd({ nsfw: channel.nsfw });
```

Ask **after** your bot has answered, so the member gets what they came for first.

Pass what your bot knows about the server as well: `locale`, `name`, `description` and `memberCount`. See [Servers and their off switch]({{ '/server-off-switch/' | relative_url }}).

## Post

`result.data.message` is a ready Discord payload with `embeds` and `components`. Pass it as is.

```ts
if (!result.success) return;
const sent = await interaction.followUp(result.data.message);
```

With a channel instead of an interaction, `channel.send(result.data.message)` works the same way.

> Post the message unchanged. The label and the tracked button are part of it.
{: .warning}

## Confirm

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

Confirming tells DiscorAds the ad is really on screen. An ad that is not confirmed within two minutes is cancelled and its budget goes back to the advertiser. Confirming twice changes nothing.

## Delete the ads that ended

An ad runs for a set time, given in `result.data.endsAt`. Once it has ended, its clicks are no longer paid and its message should leave the channel. With a live key, each answer to `requestAd()` lists the ads of your bot that ended on that server and whose message is still there, even when there is no new ad to post. Take them from the `GuildClient`, delete each message, then report it. With discord.js (`Routes` and `RESTJSONErrorCodes` come from `discord.js`):

```ts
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

`takeEndedAds()` hands each ad out once. An ad you do not report stays listed in the next answers, so a message you could not delete comes back later. A message, or a channel, someone already deleted counts as deleted: report it. Reporting twice changes nothing.

Your bot deletes its own message: it only needs to see the channel, not **Manage Messages**. Delete with the bot token: the token of an interaction only lasts 15 minutes, and an ad usually runs longer.

`sendAd` from `@discorads/sdk/discordjs` does all of this for you, in the background: the ad being posted never waits for it, and a missing permission never makes it fail.

## Pace

{% include pace-example.html %}

You do not need to count: ask as often as you like. While a server is on cooldown the SDK answers from memory, without calling the API.

A server does not get the same ad twice within 10 minutes. When no other ad matches, the answer is `NO_FILL` and the SDK asks the API again after 15 seconds at the earliest.
