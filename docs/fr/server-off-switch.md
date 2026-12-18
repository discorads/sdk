---
ref: server-off-switch
permalink: /fr/server-off-switch/
title: Les serveurs et leur interrupteur
description: Un administrateur de serveur n'a rien à configurer. Il peut désactiver les messages sponsorisés sur son serveur, puis les réactiver.
---

## Rien à configurer

Dès que votre bot demande des pubs, chaque serveur où il se trouve peut en recevoir. Aucun administrateur n'a de commande à lancer ni de choix à faire avant.

## Ce que le SDK envoie sur un serveur

À chaque demande de pub, DiscorAds reçoit :

| Champ | Côté discord.js |
| --- | --- |
| Identifiant du serveur | `interaction.guildId`, dans l'adresse |
| `locale` | `interaction.guildLocale` |
| `name` | `guild.name` |
| `description` | `guild.description` |
| `memberCount` | `guild.memberCount` |

DiscorAds reconnaît le serveur à partir de ces champs. Rien n'est envoyé sur ses membres.

`sendAd`, dans `@discorads/sdk/discordjs`, les lit dans l'interaction. Quand discord.js n'a pas le serveur en cache, il n'envoie que la langue. Avec le client de base, passez-les vous-même :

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

Chaque champ est facultatif. Un texte plus long que ce que l'API accepte est coupé avant l'envoi : 16 caractères pour la langue, 100 pour le nom, 1000 pour la description.

## Thèmes et langue par défaut

Ils appartiennent à votre application, pas à chaque serveur. Pendant la bêta privée, DiscorAds les règle sur votre application.

## L'interrupteur

Un administrateur de serveur peut désactiver les messages sponsorisés sur son serveur, puis les réactiver.

Avec discord.js, `initialize()` enregistre la commande `/discorads` dès que le client est prêt, et y répond :

```ts
import { initialize } from '@discorads/sdk/discordjs';

initialize(discorads, client);
```

La commande est enregistrée comme commande globale de votre application, à côté des vôtres. Elle n'est écrite que si elle manque ou diffère de la version du SDK : un redémarrage ne la réécrit pas.

Si votre bot enregistre lui-même ses commandes en écrasant la liste entière (`client.application.commands.set()` ou `PUT /applications/{id}/commands`), cet écrasement supprime `/discorads`. Ajoutez `discoradsCommand` à votre liste et coupez l'enregistrement :

```ts
import { discoradsCommand, initialize } from '@discorads/sdk/discordjs';

await rest.put(Routes.applicationCommands(applicationId), {
  body: [...commands, discoradsCommand],
});

initialize(discorads, client, { registerCommand: false });
```

| Sous-commande | Ce qu'elle fait |
| --- | --- |
| `/discorads status` | Dit si les messages sponsorisés sont activés, et depuis quand ils sont désactivés |
| `/discorads disable` | Les désactive sur le serveur |
| `/discorads enable` | Les réactive |

Par défaut, seuls les membres qui ont la permission **Gérer le serveur** peuvent utiliser la commande. Elle répond en anglais ou en français, dans une carte que seul le membre voit.

Sans les aides, appelez le client du serveur depuis votre propre commande :

```ts
const guild = discorads.guild(interaction.guildId);

await guild.disable();
await guild.enable();
const state = await guild.get();
```

`get()` répond `{ guildId, enabled, disabledAt }`. Un serveur que DiscorAds n'a jamais vu est lu comme activé. Désactiver ou réactiver deux fois ne change rien.

> Limitez votre commande avec `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` pour que les membres ordinaires ne puissent pas la lancer.
{: .tip}

Après `disable()`, `requestAd()` répond `GUILD_NOT_ENABLED` pour ce serveur jusqu'à ce qu'il soit réactivé.
