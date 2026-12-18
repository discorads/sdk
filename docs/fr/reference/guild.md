---
ref: guild
permalink: /fr/reference/guild/
title: Guild
description: L'état de l'interrupteur d'un serveur, renvoyé par guilds.get() et guilds.enable().
---

```ts
import type { Guild } from '@discorads/sdk';
```

| Propriété | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifiant du serveur |
| `enabled` | `boolean` | Si les messages sponsorisés sont activés |
| `disabledAt` | `string | null` | Quand un administrateur les a désactivés, en date ISO 8601 ; `null` tant qu'ils sont activés |
