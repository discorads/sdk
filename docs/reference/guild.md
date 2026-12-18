---
ref: guild
permalink: /reference/guild/
title: Guild
description: The state of the off switch of a server, returned by guilds.get() and guilds.enable().
---

```ts
import type { Guild } from '@discorads/sdk';
```

| Property | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifier of the server |
| `enabled` | `boolean` | Whether sponsored messages are on |
| `disabledAt` | `string | null` | When an administrator turned them off, as an ISO 8601 date; `null` while they are on |
