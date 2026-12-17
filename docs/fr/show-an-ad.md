---
ref: show-an-ad
permalink: /fr/show-an-ad/
title: Afficher une pub
description: Demander, poster, confirmer. Trois appels, dans cet ordre.
---

## Demander

```ts
const result = await discorads.guild(guildId).requestAd({ nsfw: channel.nsfw });
```

Demandez **après** la réponse de votre bot : le membre obtient d'abord ce qu'il est venu chercher.

Passez aussi ce que votre bot sait du serveur : `locale`, `name`, `description` et `memberCount`. Voir [Les serveurs et leur interrupteur]({{ '/fr/server-off-switch/' | relative_url }}).

## Poster

`result.data.message` est un message Discord prêt à l'emploi, avec `embeds` et `components`. Passez-le tel quel.

```ts
if (!result.success) return;
const sent = await interaction.followUp(result.data.message);
```

Avec un salon à la place d'une interaction, `channel.send(result.data.message)` fonctionne de la même façon.

> Postez le message sans le modifier. La mention et le bouton suivi en font partie.
{: .warning}

## Confirmer

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

La confirmation indique à DiscorAds que la pub est réellement à l'écran. Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur. Confirmer deux fois ne change rien.

## Supprimer les pubs terminées

Une pub dure un temps donné, indiqué dans `result.data.endsAt`. Une fois terminée, ses clics ne sont plus payés et son message doit quitter le salon. Avec une clé live, chaque réponse à `requestAd()` liste les pubs de votre bot terminées sur ce serveur dont le message est encore là, même quand il n'y a pas de nouvelle pub à poster. Récupérez-les sur le `GuildClient`, supprimez chaque message, puis signalez-le. Avec discord.js (`Routes` et `RESTJSONErrorCodes` viennent de `discord.js`) :

```ts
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

`takeEndedAds()` donne chaque pub une seule fois. Une pub non signalée reste listée dans les réponses suivantes : un message que vous n'avez pas pu supprimer revient plus tard. Un message, ou un salon, que quelqu'un a déjà supprimé compte comme supprimé : signalez-le. Signaler deux fois ne change rien.

Votre bot supprime son propre message : il lui suffit de voir le salon, sans **Gérer les messages**. Supprimez avec le jeton du bot : le jeton d'une interaction ne dure que 15 minutes, et une pub dure en général plus longtemps.

`sendAd` de `@discorads/sdk/discordjs` fait tout cela pour vous, en arrière-plan : la pub en cours d'envoi ne l'attend jamais, et une permission manquante ne la fait jamais échouer.

## Rythme

{% include pace-example.html %}

Inutile de compter : demandez aussi souvent que vous voulez. Tant qu'un serveur est en délai, le SDK répond de mémoire, sans appeler l'API.

Un serveur ne reçoit pas deux fois la même pub en moins de 10 minutes. Si aucune autre pub ne correspond, la réponse est `NO_FILL` et le SDK ne rappelle l'API qu'après 15 secondes au plus tôt.
