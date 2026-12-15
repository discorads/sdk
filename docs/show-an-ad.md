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

## Pace

{% include pace-example.html %}

You do not need to count: ask as often as you like. While a server is on cooldown the SDK answers from memory, without calling the API.

A server does not get the same ad twice within 10 minutes. When no other ad matches, the answer is `NO_FILL` and the SDK asks the API again after 15 seconds at the earliest.
