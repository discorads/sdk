---
ref: quickstart
permalink: /fr/quickstart/
title: Démarrage rapide
description: Affichez votre premier message sponsorisé en cinq minutes.
---

## Installer

{% include install.html %}

Node 22 ou plus. Le paquet fonctionne avec `import` et avec `require`.

## Créer le client

```ts
import { DiscorAdsClient } from '@discorads/sdk';

const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
});
```

> Commencez avec une clé de test. Elle commence par `da_test_` et renvoie toujours une pub d'exemple. Voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).
{: .tip}

## Afficher une pub après votre réponse

```ts
await interaction.reply(answer);

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: interaction.channel.nsfw,
});
if (!result.success) return;

const sent = await interaction.followUp(result.data.message);
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

C'est toute l'intégration :

1. Votre bot répond d'abord.
2. `requestAd()` renvoie un message, ou la raison pour laquelle il n'y en a pas.
3. Vous postez le message et confirmez où il se trouve.
{: .steps}

> Aucun appel ne lève d'exception. Si DiscorAds est lent ou en panne, `result.success` vaut `false` et votre bot continue.
{: .note}

## Pour aller plus loin

- [Activer un serveur]({{ '/fr/enable-a-server/' | relative_url }}) : rien ne s'affiche tant qu'un administrateur n'a pas accepté.
- [Quand il n'y a pas de pub]({{ '/fr/no-ad/' | relative_url }}) : chaque raison, et quoi faire.
