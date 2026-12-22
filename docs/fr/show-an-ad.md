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

const result = await discorads.ads.request(interaction.guildId, {
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Demandez la pub **après** la réponse de votre bot : le membre reçoit d'abord sa réponse, et la pub ne la retarde jamais.

`ads.request()` envoie le contexte du serveur à DiscorAds, qui s'en sert pour reconnaître le serveur. `nsfw` reste dans le SDK : dans un salon réservé aux adultes, l'appel échoue avec `CHANNEL_NOT_ELIGIBLE` sans requête. Voir [Les serveurs et leur interrupteur]({{ '/fr/server-off-switch/' | relative_url }}).

## Poster

`result.data.message` est un message Discord avec `embeds` et `components`. Passez-le tel quel :

```ts
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
```

Hors d'une interaction, `channel.send(result.data.message)` prend le même contenu.

> Postez le message sans le modifier et dans un message à part. La mention **Sponsorisé** et le bouton suivi en font partie.
{: .warning}

## Publique ou éphémère

Par défaut, une pub est publique : tout le salon la voit. Après une interaction, vous pouvez ne la montrer qu'au membre qui a utilisé votre bot. Avec `sendAd()`, quelle que soit l'interaction (commande slash, menu contextuel, bouton, menu déroulant ou formulaire) :

```ts
await sendAd(discorads, interaction, { ephemeral: true });
```

Avec le client principal, ajoutez l'indicateur au moment de poster. Le reste du message ne change pas :

```ts
import { MessageFlags } from 'discord.js';

const sent = await interaction.followUp({ ...result.data.message, flags: MessageFlags.Ephemeral });
```

Choisissez-la quand votre bot répond en privé, pour qu'une commande privée n'affiche pas une pub à tout le salon. Avant de le faire :

- Un seul membre voit la pub au lieu de tout le salon : elle peut recevoir moins de clics, et seuls les clics sont payés.
- Elle compte comme toute autre pub : le serveur attend aussi longtemps avant la suivante.
- Elle se confirme de la même façon.
- Discord ne propose les messages éphémères qu'après une interaction : `channel.send()` poste toujours un message public.
- Elle quitte l'écran quand le membre la ferme ou redémarre Discord. Une fois terminée, elle est listée comme les autres, et un message que Discord ne trouve plus compte comme supprimé.

> Après `deferReply()`, envoyez votre réponse avec `editReply()` avant la pub. Tant que ce n'est pas fait, Discord met le premier message de suivi à la place de la réponse en attente et ignore son indicateur.
{: .warning}

## Confirmer

```ts
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

La confirmation indique à DiscorAds que la pub est à l'écran, et où. Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur. Confirmer deux fois ne change rien. `confirm()` est répété une fois après une erreur réseau, un délai dépassé ou une réponse `5xx`.

## Supprimer les pubs terminées

Une pub dure jusqu'à `result.data.endsAt`. Une fois terminée, ses clics ne sont plus payés et son message doit quitter le salon.

Avec une clé live, chaque réponse à `ads.request()` liste les pubs de votre bot terminées sur ce serveur dont le message n'a pas été signalé supprimé, même quand il n'y a pas de nouvelle pub à poster. Le client les garde par serveur ; `ads.takeEnded(guildId)` remet chacune une seule fois. Supprimez le message, puis signalez-le avec `confirmRemoved()`. Avec discord.js :

```ts
const GONE = [10003, 10008]; // salon inconnu, message inconnu

const result = await discorads.ads.request(guildId);

const guild = await client.guilds.fetch(guildId);
for (const ended of discorads.ads.takeEnded(guildId)) {
  const deleted = await guild.channels
    .fetch(ended.channelId)
    .then((channel) => (channel?.isTextBased() ? channel.messages.delete(ended.messageId) : undefined))
    .then(() => true, (error) => GONE.includes(error.code));
  if (deleted) {
    await ended.confirmRemoved();
  }
}
```

- Un message, ou un salon, que quelqu'un a déjà supprimé compte comme supprimé : signalez-le.
- Une pub non signalée est listée à nouveau dans une réponse suivante : un message que vous n'avez pas pu supprimer revient.
- Signaler deux fois ne change rien.

Supprimez par le client de votre bot, pas par l'interaction : le jeton d'une interaction expire au bout de 15 minutes, et une pub dure en général plus longtemps. `guild.channels.fetch()` lit le salon dans le cache de discord.js quand il s'y trouve. Votre bot supprime son propre message : il lui suffit de voir le salon, sans **Gérer les messages**.

Ainsi, un message n'est supprimé que quand un membre utilise à nouveau votre bot sur son serveur, parfois des heures plus tard. Pour le supprimer sans attendre, appelez [`ads.listEnded()`]({{ '/fr/reference/ads/' | relative_url }}#listended) chaque minute depuis chaque processus de votre bot : elle liste les pubs terminées de tous les serveurs, ou des shards que vous passez.

Avec discord.js, `initialize()`, dans `@discorads/sdk/discordjs`, fait tout cela pour vous, en arrière-plan, et `sendAd()` supprime les pubs listées avec sa demande.

## Rythme

{% include pace-example.html %}

Inutile de compter : appelez `ads.request()` après chaque réponse. L'API indique le temps à attendre avant la prochaine pub sur ce serveur, `retryAfterSeconds`, et jusque-là le client répond de mémoire, sans appeler l'API.

Un serveur ne reçoit pas deux fois la même pub en moins de 10 minutes. Quand aucune autre pub ne correspond, la réponse est `NO_FILL`, avec un délai de 15 secondes.
