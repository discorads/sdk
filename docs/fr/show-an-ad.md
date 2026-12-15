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

## Rythme

{% include cooldown-lab.html %}

Inutile de compter : demandez aussi souvent que vous voulez. Tant qu'un serveur est en délai, le SDK répond de mémoire, sans appeler l'API.

Un serveur ne reçoit pas deux fois la même pub en moins de 10 minutes. Si aucune autre pub ne correspond, la réponse est `NO_FILL` et le SDK ne rappelle l'API qu'après 15 secondes au plus tôt.
