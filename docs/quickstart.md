---
ref: quickstart
permalink: /quickstart/
title: Quickstart
description: Show your first sponsored message in five minutes.
---

## Install

{% include install.html %}

Requires Node 22 or later. The package works with `import` and `require`.

## Create the client

```ts
import { DiscorAdsClient } from '@discorads/sdk';

const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
});
```

> Start with a test key. It begins with `da_test_` and always returns a sample ad. See [Sandbox]({{ '/sandbox/' | relative_url }}).
{: .tip}

## Show an ad after your reply

```ts
await interaction.reply(answer);

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: interaction.channel.nsfw,
});
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

That is the whole integration:

1. Your bot answers first.
2. `requestAd()` returns a message, or a reason there is none.
3. You post the message and confirm where it went.
{: .steps}

> No call ever throws. If DiscorAds is slow or down, `result.success` is `false` and your bot carries on.
{: .note}

## Next steps

- [Turn ads on for a server]({{ '/enable-a-server/' | relative_url }}): nothing shows until an administrator opts in.
- [When there is no ad]({{ '/no-ad/' | relative_url }}): every reason, and what to do.
