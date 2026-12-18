---
ref: server-off-switch
permalink: /server-off-switch/
title: Servers and their off switch
description: A server needs no setup to receive ads. Its administrators can turn them off, and back on, with the /discorads command.
---

## No setup per server

Once your bot requests ads, every server it is on can receive them. No administrator has to run a command or choose anything first.

## What the SDK sends about a server

Each ad request carries the server context:

| Field | From discord.js | Limit |
| --- | --- | --- |
| Server identifier | `interaction.guildId`, in the route | — |
| `locale` | `interaction.guildLocale` | 16 characters |
| `name` | `guild.name` | 100 characters |
| `description` | `guild.description` | 1000 characters |
| `memberCount` | `guild.memberCount` | — |

DiscorAds recognises the server from these fields. Nothing about its members is sent: no user identifier, no message, no member list.

Every field is optional, and a longer text is cut before it is sent. `sendAd()` reads the fields from the interaction; when discord.js does not have the server in its cache, it sends the locale alone. With the core client, pass them to `ads.request()`:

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

## Topics and default language

Topics and the default language belong to your application, not to each server. During the private beta, DiscorAds sets them for your application.

## The /discorads command

The command lets the administrators of a server turn sponsored messages off and back on:

| Subcommand | Effect |
| --- | --- |
| `/discorads status` | Shows whether sponsored messages are on, and since when they are off |
| `/discorads disable` | Turns them off for the server |
| `/discorads enable` | Turns them back on |

By default only members with the **Manage Server** permission see the command; administrators can grant it to other roles in **Server Settings → Integrations**. It answers with a card that only the member sees, in English or in French depending on the member's locale.

With discord.js, `initialize()` registers the command once the client is ready and answers it:

```ts
import { initialize } from '@discorads/sdk/discordjs';

initialize(discorads, client);
```

The command is a global command of your application, next to your own. It is written only when it is missing or differs from the version of the SDK, so a restart does not rewrite it.

## Register the command yourself

A bot that registers its commands by overwriting the whole list, with `client.application.commands.set()`, deletes `/discorads` each time it does so. Put `discoradsCommand` in the list you pass, and turn the registration of `initialize()` off:

```ts
import { Events } from 'discord.js';
import { discoradsCommand, initialize } from '@discorads/sdk/discordjs';

client.once(Events.ClientReady, async (ready) => {
  await ready.application.commands.set([...commands, discoradsCommand]);
});

initialize(discorads, client, { registerCommand: false });
```

`discoradsCommand` is a plain command definition: it goes wherever your other commands go, including a deploy script you already have.

`initialize()` still answers the command. To route interactions yourself without `initialize()`, call `handleInteraction(discorads, interaction)`: see the [discord.js adapter]({{ '/reference/discordjs/' | relative_url }}#handleinteraction).

## Without discord.js

Call `discorads.guilds` from your own command:

```ts
await discorads.guilds.disable(guildId);
await discorads.guilds.enable(guildId);
const state = await discorads.guilds.get(guildId);
```

`guilds.get()` resolves to `{ guildId, enabled, disabledAt }`. A server DiscorAds has never seen reads as on. Turning a server off or on twice changes nothing.

> Reserve your command to administrators, for instance with `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` in discord.js.
{: .tip}

After `guilds.disable()`, the API answers `ads.request()` for that server with `GUILD_NOT_ENABLED`, until the server is turned back on.

> A server has one off switch for test keys and another for live keys. See [Sandbox]({{ '/sandbox/' | relative_url }}).
{: .note}
