---
ref: discorads-command
permalink: /reference/discorads-command/
title: discoradsCommand
description: The /discorads command, as sent to Discord. Use it when your bot registers its commands itself.
---

```ts
import { discoradsCommand } from '@discorads/sdk/discordjs';
```

```ts
const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody
```

| Field | Value |
| --- | --- |
| `name` | `discorads` |
| `default_member_permissions` | `'32'`: **Manage Server** |
| `contexts` | `[0]`: servers only |
| `integration_types` | `[0]`: servers that installed the bot |
| Subcommands | `status`, `enable`, `disable` |
| Localizations | Descriptions in English and French |

Server administrators can grant the command to other roles in **Server Settings → Integrations**.
