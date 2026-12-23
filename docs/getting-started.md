---
ref: getting-started
permalink: /
redirect_from: /quickstart/
title: Getting started
description: Install the SDK, connect it to your discord.js client, and post a first sponsored message with a test key.
---

## Prerequisites

- **Node.js 22** or later. The package ships ES modules and CommonJS, with their type definitions.
- **discord.js 14.22** or later, for the helpers of `@discorads/sdk/discordjs`. The core entry, `@discorads/sdk`, works without any Discord library.
- **An API key** of your DiscorAds application. Build with a test key, which starts with `da_test_`: it returns sample ads and nothing is billed. See [Sandbox]({{ '/sandbox/' | relative_url }}).

## Installation

{% include install.html %}

The package has no runtime dependency. discord.js is an optional peer dependency: only `@discorads/sdk/discordjs` relies on it, and for its types alone.

## Create the client

`DiscorAdsClient` is the entry point of the SDK. It holds your API key, sends every call to the DiscorAds API, and remembers, for each Discord server, the wait set by the API. Create a single instance when your bot starts and share it.

```ts
import { DiscorAdsClient } from '@discorads/sdk';

export const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
});
```

The constructor sends no request. To check the key at startup, call `me()`: it returns the application the key belongs to and its mode.

```ts
const me = await discorads.me();
if (me.success) {
  console.log(`DiscorAds: ${me.data.name}, ${me.data.mode} key`);
} else {
  console.error(`DiscorAds: ${me.error.code}`);
}
```

## Connect it to discord.js

`initialize()` binds the SDK to your discord.js `Client`. Call it once, before or after `login()`.

```ts
import { Client, GatewayIntentBits } from 'discord.js';
import { initialize } from '@discorads/sdk/discordjs';

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

initialize(discorads, client);

await client.login(process.env.DISCORD_TOKEN);
```

It takes care of two things:

1. **The `/discorads` command.** Once the client is ready, it registers this global command, through which a server administrator turns sponsored messages off and back on. The command is written only when it is missing or differs from the version of the SDK.
2. **Its answers.** It listens to `interactionCreate` and answers `/discorads`. Every other interaction reaches your own listeners untouched.
{: .steps}

> If your bot overwrites its whole command list at deployment (`commands.set()`, or `PUT` on the commands route), that overwrite deletes `/discorads`. Add `discoradsCommand` to your list and pass `registerCommand: false`. See [Register the command yourself]({{ '/server-off-switch/' | relative_url }}#register-the-command-yourself).
{: .note}

## Post your first ad

A sponsored message is a follow-up: your bot answers the interaction first, then posts the ad as a separate message. `sendAd()` requests an ad for the server, posts it and confirms it to DiscorAds.

```ts
import { Events } from 'discord.js';
import { sendAd } from '@discorads/sdk/discordjs';

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'quiz') return;

  await interaction.reply('Correct! Paris is the capital of France. +10 points');
  await sendAd(discorads, interaction);
});
```

Run `/quiz` on a server where your bot is installed. The ad follows your answer, as its own message. With a test key it is a sample ad whose footer reads **DiscorAds sandbox**; with a live key, a real ad:

{% include discord-demo.html %}

`sendAd()` resolves to a `Result<AdDelivery>` and never throws. When no ad is available, or DiscorAds cannot be reached, `result.success` is `false` and `result.error.code` gives the reason: your handler needs neither `try`/`catch` nor a branch for it. See [When there is no ad]({{ '/no-ad/' | relative_url }}).

The whole channel sees the ad. To show it only to the member who ran the command, pass `{ ephemeral: true }` as the third argument. See [Public or ephemeral]({{ '/show-an-ad/' | relative_url }}#public-or-ephemeral).

> Real ads come with the live key, which starts with `da_live_`. Keep it in the environment of your production bot, and the test key in every other.
{: .tip}

## Without discord.js

The helpers are optional. With another library, or to control each step, call the client directly: `discorads.ads.request(guildId)`, post `result.data.message`, then `result.data.confirm()`. [Show an ad]({{ '/show-an-ad/' | relative_url }}) walks through these calls, and the [HTTP API]({{ '/http-reference/' | relative_url }}) describes the routes behind them for bots written in another language.

## Next steps

- [The client]({{ '/client/' | relative_url }}): what the client keeps in memory, how calls time out and retry, and how results are shaped.
- [Servers and their off switch]({{ '/server-off-switch/' | relative_url }}): what the SDK sends about a server, and how an administrator turns ads off.
- [SDK reference]({{ '/reference/discorads-client/' | relative_url }}): every class, method, option and type of the package.
