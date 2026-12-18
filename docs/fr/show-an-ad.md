---
ref: show-an-ad
permalink: /fr/show-an-ad/
title: Afficher une pub
description: Demander une pub, la poster, la confirmer, puis supprimer son message une fois terminée. Cette page passe en revue chaque appel du client principal.
---

`sendAd()`, dans `@discorads/sdk/discordjs`, enchaîne ces appels pour discord.js. Cette page les décrit un par un, pour une autre bibliothèque ou quand vous voulez maîtriser chaque étape.

## Demander

```ts
const { channel, guild } = interaction;

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Demandez la pub **après** la réponse de votre bot : le membre reçoit d'abord sa réponse, et la pub ne la retarde jamais.

`requestAd()` envoie le contexte du serveur à DiscorAds, qui s'en sert pour reconnaître le serveur. `nsfw` reste dans le SDK : dans un salon réservé aux adultes, l'appel échoue avec `CHANNEL_NOT_ELIGIBLE` sans requête. Voir [Les serveurs et leur interrupteur]({{ '/fr/server-off-switch/' | relative_url }}).

## Poster

`result.data.message` est un message Discord avec `embeds` et `components`. Passez-le tel quel :

```ts
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
```

Hors d'une interaction, `channel.send(result.data.message)` prend le même contenu.

> Postez le message sans le modifier et dans un message à part. La mention **Sponsorisé** et le bouton suivi en font partie.
{: .warning}

## Confirmer

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

La confirmation indique à DiscorAds que la pub est à l'écran, et où. Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur. Confirmer deux fois ne change rien. `confirm()` est répété une fois après une erreur réseau, un délai dépassé ou une réponse `5xx`.

## Supprimer les pubs terminées

Une pub dure jusqu'à `result.data.endsAt`. Une fois terminée, ses clics ne sont plus payés et son message doit quitter le salon.

Avec une clé live, chaque réponse à `requestAd()` liste les pubs de votre bot terminées sur ce serveur dont le message n'a pas été signalé supprimé, même quand il n'y a pas de nouvelle pub à poster. Le `GuildClient` les garde ; `takeEndedAds()` remet chacune une seule fois. Supprimez le message, puis signalez-le avec `confirmRemoved()`. Avec discord.js :

```ts
import { RESTJSONErrorCodes, Routes } from 'discord.js';

const guild = discorads.guild(guildId);
const result = await guild.requestAd();

const gone = [RESTJSONErrorCodes.UnknownMessage, RESTJSONErrorCodes.UnknownChannel];
for (const ended of guild.takeEndedAds()) {
  const deleted = await client.rest
    .delete(Routes.channelMessage(ended.channelId, ended.messageId))
    .then(() => true, (error) => gone.includes(error.code));
  if (deleted) {
    await ended.confirmRemoved();
  }
}
```

- Un message, ou un salon, que quelqu'un a déjà supprimé compte comme supprimé : signalez-le.
- Une pub non signalée est listée à nouveau dans une réponse suivante : un message que vous n'avez pas pu supprimer revient.
- Signaler deux fois ne change rien.

Supprimez avec le jeton du bot, par `client.rest`. Le jeton d'une interaction expire au bout de 15 minutes, et une pub dure en général plus longtemps. Votre bot supprime son propre message : il lui suffit de voir le salon, sans **Gérer les messages**.

## Rythme

{% include pace-example.html %}

Inutile de compter : appelez `requestAd()` après chaque réponse. L'API indique le temps à attendre avant la prochaine pub sur ce serveur, `retryAfterSeconds`, et jusque-là le `GuildClient` répond de mémoire, sans appeler l'API.

Un serveur ne reçoit pas deux fois la même pub en moins de 10 minutes. Quand aucune autre pub ne correspond, la réponse est `NO_FILL`, avec un délai de 15 secondes.
