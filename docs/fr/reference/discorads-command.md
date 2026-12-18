---
ref: discorads-command
permalink: /fr/reference/discorads-command/
title: discoradsCommand
description: La commande /discorads, telle qu'envoyée à Discord. Servez-vous-en quand votre bot enregistre lui-même ses commandes.
---

```ts
import { discoradsCommand } from '@discorads/sdk/discordjs';
```

```ts
const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody
```

| Champ | Valeur |
| --- | --- |
| `name` | `discorads` |
| `default_member_permissions` | `'32'` : **Gérer le serveur** |
| `contexts` | `[0]` : serveurs seulement |
| `integration_types` | `[0]` : serveurs qui ont installé le bot |
| Sous-commandes | `status`, `enable`, `disable` |
| Traductions | Descriptions en anglais et en français |

Les administrateurs d'un serveur peuvent ouvrir la commande à d'autres rôles dans **Paramètres du serveur → Intégrations**.
