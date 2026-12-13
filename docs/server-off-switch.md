---
ref: server-off-switch
permalink: /server-off-switch/
title: Servers and their off switch
description: A server administrator has nothing to set up. They can turn sponsored messages off for their server, and back on.
---

## Nothing to set up

Once your bot asks for ads, every server it is on can get them. No administrator has to run a command or pick anything first.

## What the SDK sends about a server

With each ad request, DiscorAds receives:

| Field | From discord.js |
| --- | --- |
| Server identifier | `interaction.guildId`, in the address |
| `locale` | `interaction.guildLocale` |
| `name` | `guild.name` |
| `description` | `guild.description` |
| `memberCount` | `guild.memberCount` |

DiscorAds recognises the server from these fields. Nothing about its members is sent.

`sendAd` from `@discorads/sdk/discordjs` reads them from the interaction. When discord.js does not have the server in its cache, it sends the locale alone. With the core client, pass them yourself:

```ts
const guild = interaction.guild;

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: interaction.channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Every field is optional. A text longer than the API takes is cut before it is sent: 16 characters for the locale, 100 for the name, 1000 for the description.

## Topics and default language

They belong to your application, not to each server. During the private beta, DiscorAds sets them on your application.

## The off switch

A server administrator can turn sponsored messages off for their server, and back on.

With the discord.js helpers, register the `/discorads` command and let it answer:

```ts
import { discoradsCommand, handleInteraction } from '@discorads/sdk/discordjs';

await client.application.commands.create(discoradsCommand);

client.on('interactionCreate', (interaction) => handleInteraction(discorads, interaction));
```

| Subcommand | What it does |
| --- | --- |
| `/discorads status` | Says whether sponsored messages are on, and since when they are off |
| `/discorads disable` | Turns them off for the server |
| `/discorads enable` | Turns them back on |

By default, only members with the **Manage Server** permission can use the command. It answers in English or in French, in a card only the member sees.

Without the helpers, call the server client from your own command:

```ts
const guild = discorads.guild(interaction.guildId);

await guild.disable();
await guild.enable();
const state = await guild.get();
```

`get()` answers `{ guildId, enabled, disabledAt }`. A server DiscorAds has never seen reads as on. Turning a server off or on twice changes nothing.

> Restrict your command with `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` so regular members cannot run it.
{: .tip}

After `disable()`, `requestAd()` answers `GUILD_NOT_ENABLED` for that server until it is turned back on.
