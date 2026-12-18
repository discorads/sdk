---
ref: server-off-switch
permalink: /fr/server-off-switch/
title: Les serveurs et leur interrupteur
description: Un serveur n'a rien à configurer pour recevoir des pubs. Ses administrateurs peuvent les désactiver, et les réactiver, avec la commande /discorads.
---

## Aucune configuration par serveur

Dès que votre bot demande des pubs, chaque serveur où il se trouve peut en recevoir. Aucun administrateur n'a de commande à lancer ni de choix à faire avant.

## Ce que le SDK envoie sur un serveur

Chaque demande de pub porte le contexte du serveur :

| Champ | Depuis discord.js | Limite |
| --- | --- | --- |
| Identifiant du serveur | `interaction.guildId`, dans la route | — |
| `locale` | `interaction.guildLocale` | 16 caractères |
| `name` | `guild.name` | 100 caractères |
| `description` | `guild.description` | 1000 caractères |
| `memberCount` | `guild.memberCount` | — |

DiscorAds reconnaît le serveur à partir de ces champs. Rien n'est envoyé sur ses membres : aucun identifiant d'utilisateur, aucun message, aucune liste de membres.

Chaque champ est facultatif, et un texte plus long est coupé avant l'envoi. `sendAd()` lit les champs dans l'interaction ; quand discord.js n'a pas le serveur en cache, il n'envoie que la langue. Avec le client principal, passez-les à `ads.request()` :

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

## Thèmes et langue par défaut

Les thèmes et la langue par défaut appartiennent à votre application, pas à chaque serveur. Pendant la bêta privée, DiscorAds les règle pour votre application.

## La commande /discorads

La commande permet aux administrateurs d'un serveur de désactiver et de réactiver les messages sponsorisés :

| Sous-commande | Effet |
| --- | --- |
| `/discorads status` | Indique si les messages sponsorisés sont activés, et depuis quand ils sont désactivés |
| `/discorads disable` | Les désactive sur le serveur |
| `/discorads enable` | Les réactive |

Par défaut, seuls les membres qui ont la permission **Gérer le serveur** voient la commande ; les administrateurs peuvent l'ouvrir à d'autres rôles dans **Paramètres du serveur → Intégrations**. Elle répond par une carte que seul le membre voit, en anglais ou en français selon la langue du membre.

Avec discord.js, `initialize()` enregistre la commande dès que le client est prêt et y répond :

```ts
import { initialize } from '@discorads/sdk/discordjs';

initialize(discorads, client);
```

La commande est une commande globale de votre application, à côté des vôtres. Elle n'est écrite que si elle manque ou diffère de la version du SDK : un redémarrage ne la réécrit pas.

## Enregistrer la commande vous-même

Un bot qui enregistre ses commandes en écrasant toute la liste, avec `client.application.commands.set()`, supprime `/discorads` à chaque fois. Mettez `discoradsCommand` dans la liste que vous passez, et coupez l'enregistrement d'`initialize()` :

```ts
import { Events } from 'discord.js';
import { discoradsCommand, initialize } from '@discorads/sdk/discordjs';

client.once(Events.ClientReady, async (ready) => {
  await ready.application.commands.set([...commands, discoradsCommand]);
});

initialize(discorads, client, { registerCommand: false });
```

`discoradsCommand` est une simple définition de commande : elle va là où vont vos autres commandes, y compris dans un script de déploiement que vous avez déjà.

`initialize()` répond toujours à la commande. Pour router les interactions vous-même sans `initialize()`, appelez `handleInteraction(discorads, interaction)` : voir l'[adaptateur discord.js]({{ '/fr/reference/discordjs/' | relative_url }}#handleinteraction).

## Sans discord.js

Appelez `discorads.guilds` depuis votre propre commande :

```ts
await discorads.guilds.disable(guildId);
await discorads.guilds.enable(guildId);
const state = await discorads.guilds.get(guildId);
```

`guilds.get()` se résout en `{ guildId, enabled, disabledAt }`. Un serveur que DiscorAds n'a jamais vu est lu comme activé. Désactiver ou réactiver deux fois ne change rien.

> Réservez votre commande aux administrateurs, par exemple avec `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` dans discord.js.
{: .tip}

Après `guilds.disable()`, l'API répond à `ads.request()` pour ce serveur avec `GUILD_NOT_ENABLED`, jusqu'à ce qu'il soit réactivé.

> Un serveur a un interrupteur pour les clés de test et un autre pour les clés live. Voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).
{: .note}
