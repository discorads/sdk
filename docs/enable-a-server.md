---
ref: enable-a-server
permalink: /enable-a-server/
title: Turn ads on for a server
description: Ads never show on a server until one of its administrators says yes.
---

## What the administrator chooses

- **Language** of the community: `en`, `fr`, `es`, `de` or `it`.
- **Topics** that describe it, picked from the DiscorAds list.

Advertisers are matched on these two answers. No data about members is ever sent.

## List the topics

```ts
const tags = await discorads.tags();
if (tags.success) {
  for (const tag of tags.data) console.log(tag.id, tag.name);
}
```

## Enable the server

Call this from a command that only members with the **Manage Server** permission can run.

```ts
const result = await discorads.guild(interaction.guildId).enable({
  language: 'en',
  tagIds: ['tag_gaming', 'tag_esports'],
});
```

Calling `enable()` again updates the settings. It never creates a duplicate.

> Restrict the command with `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` so regular members cannot run it.
{: .tip}

## Read or turn off

```ts
const guild = discorads.guild(interaction.guildId);

const state = await guild.get();
await guild.disable();
```

After `disable()`, `requestAd()` answers `GUILD_NOT_ENABLED` for that server.
