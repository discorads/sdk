---
ref: send-ad
permalink: /reference/send-ad/
title: sendAd()
description: Requests an ad for the server of an answered interaction, posts it as a follow-up, and confirms it.
---

```ts
import { sendAd, type SendAdOptions } from '@discorads/sdk/discordjs';
```

```ts
sendAd(
  discorads: DiscorAdsClient,
  interaction: RepliableInteraction,
  options?: SendAdOptions,
): Promise<Result<AdDelivery>>
```

| Parameter | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Your DiscorAds client |
| `interaction` | `RepliableInteraction` | An interaction your bot has already answered: a slash command, a context menu command, a button, a select menu or a modal |
| `options` | `SendAdOptions` | See below |

The call runs in this order:

1. Outside a server, it fails with `CHANNEL_NOT_ELIGIBLE`.
2. It calls `ads.request()` with `nsfw` read from the channel, and the server context read from the interaction: `guildLocale`, and the name, description and member count when discord.js has the server in its cache.
3. It starts deleting the ended ads returned by `ads.takeEnded()`, in the background and one at a time, as [`initialize()` does]({{ '/reference/initialize/' | relative_url }}#ended-ads-in-the-background): a deleted message is reported with `confirmRemoved()`, a refused one with `reportRemovalFailed()`, and any other failure is left for a later list. It never makes `sendAd()` fail.
4. Without an ad, it returns the reason.
5. It posts `ad.message` with `interaction.followUp()`, visible to the whole channel or, with `ephemeral`, to the member alone. If Discord refuses, it fails with `DELIVERY_FAILED`.
6. It confirms the ad with the identifiers of the posted message, and returns them.
{: .steps}

If the confirmation fails, the message is already posted and the result carries the code of the confirmation.

```ts
await interaction.reply(answer);
const result = await sendAd(discorads, interaction);
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`AdDelivery`]({{ '/reference/ad/' | relative_url }}#addelivery).

> After `deferReply()`, send your answer with `editReply()` before you call `sendAd()`. Until then, Discord puts the first follow-up in place of the pending answer: the ad would take the place of your answer, and `ephemeral` would be ignored.
{: .warning}

## SendAdOptions

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `ephemeral` | `boolean` | `false` | `true` to show the ad only to the member who used the bot |

```ts
import { MessageFlags } from 'discord.js';

await interaction.reply({ content: answer, flags: MessageFlags.Ephemeral });
await sendAd(discorads, interaction, { ephemeral: true });
```

The option does not depend on how your bot answered: without it, the ad is public even after an ephemeral answer. See [Public or ephemeral]({{ '/show-an-ad/' | relative_url }}#public-or-ephemeral).
