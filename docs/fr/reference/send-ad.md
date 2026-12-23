---
ref: send-ad
permalink: /fr/reference/send-ad/
title: sendAd()
description: Demande une pub pour le serveur d'une interaction déjà traitée, la poste en message de suivi et la confirme.
---

```ts
import { sendAd, type SendAdOptions } from '@discorads/sdk/discordjs';
```

```ts
sendAd(
  discorads: DiscorAdsClient,
  interaction: RepliableInteraction,
  options?: SendAdOptions,
): Promise<Result<AdDelivery>>
```

| Paramètre | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Votre client DiscorAds |
| `interaction` | `RepliableInteraction` | Une interaction à laquelle votre bot a déjà répondu : commande slash, commande de menu contextuel, bouton, menu déroulant ou formulaire |
| `options` | `SendAdOptions` | Voir plus bas |

L'appel se déroule dans cet ordre :

1. Hors d'un serveur, il échoue avec `CHANNEL_NOT_ELIGIBLE`.
2. Il appelle `ads.request()` avec `nsfw` lu dans le salon, et le contexte du serveur lu dans l'interaction : `guildLocale`, et le nom, la description et le nombre de membres quand discord.js a le serveur en cache.
3. Il lance en arrière-plan la suppression des pubs terminées renvoyées par `ads.takeEnded()`, une par une, [comme `initialize()`]({{ '/fr/reference/initialize/' | relative_url }}#les-pubs-terminées-en-arrière-plan) : un message supprimé est signalé avec `confirmRemoved()`, un message refusé avec `reportRemovalFailed()`, et tout autre échec est laissé à une liste suivante. Cela ne fait jamais échouer `sendAd()`.
4. Sans pub, il renvoie la raison.
5. Il poste `ad.message` avec `interaction.followUp()`, visible par tout le salon ou, avec `ephemeral`, par le membre seul. Si Discord refuse, il échoue avec `DELIVERY_FAILED`.
6. Il confirme la pub avec les identifiants du message posté, et les renvoie.
{: .steps}

Si la confirmation échoue, le message est déjà posté et le résultat porte le code de la confirmation.

```ts
await interaction.reply(answer);
const result = await sendAd(discorads, interaction);
```

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`AdDelivery`]({{ '/fr/reference/ad/' | relative_url }}#addelivery).

> Après `deferReply()`, envoyez votre réponse avec `editReply()` avant d'appeler `sendAd()`. Tant que ce n'est pas fait, Discord met le premier message de suivi à la place de la réponse en attente : la pub prendrait la place de votre réponse, et `ephemeral` serait ignoré.
{: .warning}

## SendAdOptions

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `ephemeral` | `boolean` | `false` | `true` pour ne montrer la pub qu'au membre qui a utilisé le bot |

```ts
import { MessageFlags } from 'discord.js';

await interaction.reply({ content: answer, flags: MessageFlags.Ephemeral });
await sendAd(discorads, interaction, { ephemeral: true });
```

L'option ne dépend pas de la façon dont votre bot a répondu : sans elle, la pub est publique même après une réponse éphémère. Voir [Publique ou éphémère]({{ '/fr/show-an-ad/' | relative_url }}#publique-ou-éphémère).
