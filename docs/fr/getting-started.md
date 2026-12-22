---
ref: getting-started
permalink: /fr/
redirect_from: /fr/quickstart/
title: Premiers pas
description: Installez le SDK, branchez-le sur votre client discord.js et postez un premier message sponsorisé avec une clé de test.
---

## Prérequis

- **Node.js 22** ou plus. Le paquet est livré en modules ES et en CommonJS, avec leurs définitions de types.
- **discord.js 14.22** ou plus, pour les aides de `@discorads/sdk/discordjs`. L'entrée principale, `@discorads/sdk`, fonctionne sans aucune bibliothèque Discord.
- **Une clé d'API** de votre application DiscorAds. Développez avec une clé de test, qui commence par `da_test_` : elle renvoie des pubs d'exemple et rien n'est facturé. Voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).

## Installation

{% include install.html %}

Le paquet n'a aucune dépendance d'exécution. discord.js est une dépendance pair facultative : seule `@discorads/sdk/discordjs` s'en sert, et uniquement pour ses types.

## Créer le client

`DiscorAdsClient` est le point d'entrée du SDK. Il garde votre clé d'API, envoie chaque appel à l'API DiscorAds et retient, pour chaque serveur Discord, le délai fixé par l'API. Créez une seule instance au démarrage du bot et partagez-la.

```ts
import { DiscorAdsClient } from '@discorads/sdk';

export const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
});
```

Le constructeur n'envoie aucune requête. Pour vérifier la clé au démarrage, appelez `me()` : il renvoie l'application à laquelle la clé appartient et son mode.

```ts
const me = await discorads.me();
if (me.success) {
  console.log(`DiscorAds : ${me.data.name}, clé ${me.data.mode}`);
} else {
  console.error(`DiscorAds : ${me.error.code}`);
}
```

## Le brancher sur discord.js

`initialize()` relie le SDK à votre `Client` discord.js. Appelez-la une fois, avant ou après `login()`.

```ts
import { Client, GatewayIntentBits } from 'discord.js';
import { initialize } from '@discorads/sdk/discordjs';

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

initialize(discorads, client);

await client.login(process.env.DISCORD_TOKEN);
```

Elle prend en charge deux choses :

1. **La commande `/discorads`.** Dès que le client est prêt, elle enregistre cette commande globale, par laquelle un administrateur de serveur désactive et réactive les messages sponsorisés. La commande n'est écrite que si elle manque ou diffère de la version du SDK.
2. **Ses réponses.** Elle écoute `interactionCreate` et répond à `/discorads`. Toute autre interaction parvient intacte à vos propres écouteurs.
{: .steps}

> Si votre bot écrase toute sa liste de commandes au déploiement (`commands.set()`, ou `PUT` sur la route des commandes), cet écrasement supprime `/discorads`. Ajoutez `discoradsCommand` à votre liste et passez `registerCommand: false`. Voir [Enregistrer la commande vous-même]({{ '/fr/server-off-switch/' | relative_url }}#enregistrer-la-commande-vous-même).
{: .note}

## Poster votre première pub

Un message sponsorisé est un message de suivi : votre bot répond d'abord à l'interaction, puis poste la pub dans un message à part. `sendAd()` demande une pub pour le serveur, la poste et la confirme à DiscorAds.

```ts
import { Events } from 'discord.js';
import { sendAd } from '@discorads/sdk/discordjs';

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'quiz') return;

  await interaction.reply('Bonne réponse ! Paris est la capitale de la France. +10 points');
  await sendAd(discorads, interaction);
});
```

Lancez `/quiz` sur un serveur où votre bot est installé. La pub suit votre réponse, dans un message à part. Avec une clé de test, c'est une pub d'exemple dont le pied indique **DiscorAds sandbox** ; avec une clé live, une vraie pub :

{% include discord-demo.html %}

`sendAd()` se résout en `Result<AdDelivery>` et ne lève jamais d'exception. Quand aucune pub n'est disponible, ou que DiscorAds est injoignable, `result.success` vaut `false` et `result.error.code` en donne la raison : votre gestionnaire n'a besoin ni de `try`/`catch` ni d'une branche pour ce cas. Voir [Quand il n'y a pas de pub]({{ '/fr/no-ad/' | relative_url }}).

Tout le salon voit la pub. Pour ne la montrer qu'au membre qui a lancé la commande, passez `{ ephemeral: true }` en troisième argument. Voir [Publique ou éphémère]({{ '/fr/show-an-ad/' | relative_url }}#publique-ou-éphémère).

> Les vraies pubs arrivent avec la clé live, qui commence par `da_live_`. Gardez-la dans l'environnement de votre bot de production, et la clé de test partout ailleurs.
{: .tip}

## Sans discord.js

Les aides sont facultatives. Avec une autre bibliothèque, ou pour maîtriser chaque étape, appelez directement le client : `discorads.ads.request(guildId)`, postez `result.data.message`, puis `result.data.confirm()`. [Afficher une pub]({{ '/fr/show-an-ad/' | relative_url }}) détaille ces appels, et l'[API HTTP]({{ '/fr/http-reference/' | relative_url }}) décrit les routes qu'ils utilisent, pour les bots écrits dans un autre langage.

## Pour aller plus loin

- [Le client]({{ '/fr/client/' | relative_url }}) : ce que le client garde en mémoire, comment les appels expirent et sont relancés, et la forme des résultats.
- [Les serveurs et leur interrupteur]({{ '/fr/server-off-switch/' | relative_url }}) : ce que le SDK envoie sur un serveur, et comment un administrateur coupe les pubs.
- [Référence du SDK]({{ '/fr/reference/discorads-client/' | relative_url }}) : chaque classe, méthode, option et type du paquet.
