---
ref: discordjs
permalink: /fr/reference/discordjs/
title: Adaptateur discord.js
description: Des aides qui relient le SDK à un client discord.js. Elles passent par le client public, comme votre bot.
---

```ts
import {
  initialize, sendAd, handleInteraction, discoradsCommand,
  type InitializeOptions, type CommandRegistration,
} from '@discorads/sdk/discordjs';
```

L'adaptateur demande discord.js 14.22 ou plus, déclaré comme dépendance pair facultative. Il n'importe discord.js que pour ses types.

## initialize()

```ts
initialize(discorads: DiscorAdsClient, client: Client, options?: InitializeOptions): void
```

Relie le SDK à un client discord.js. Appelez-la une fois, avant ou après `client.login()`.

| Paramètre | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Votre client DiscorAds |
| `client` | `Client` | Votre client discord.js |
| `options` | `InitializeOptions` | Voir plus bas |

Elle fait deux choses :

1. Elle écoute `interactionCreate` et répond à `/discorads` avec `handleInteraction()`. Les autres interactions sont laissées à vos écouteurs.
2. Dès que le client est prêt, sur `clientReady` ou tout de suite s'il l'est déjà, elle enregistre `/discorads` comme commande globale de votre application. Elle lit les commandes de l'application avec leurs traductions et n'écrit `/discorads` que s'il manque ou diffère de `discoradsCommand`. Vos autres commandes ne sont pas touchées.
{: .steps}

`initialize()` ne renvoie rien : l'enregistrement se termine après l'appel, une fois le client prêt. Lisez son issue avec `onCommandRegistration`.

```ts
initialize(discorads, client, {
  onCommandRegistration: (result) => {
    if (!result.success) console.warn('DiscorAds :', result.error.message);
  },
});
```

## InitializeOptions

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `registerCommand` | `boolean` | `true` | `false` quand votre bot enregistre lui-même `discoradsCommand`. La commande reçoit toujours sa réponse |
| `onCommandRegistration` | `(result: Result<CommandRegistration>) => void` | — | Appelée une fois l'enregistrement fait, avec son issue ou `REGISTRATION_FAILED` |

## CommandRegistration

```ts
type CommandRegistration = 'created' | 'updated' | 'unchanged';
```

| Valeur | Sens |
| --- | --- |
| `'created'` | `/discorads` n'était pas enregistrée : elle a été créée |
| `'updated'` | Une autre version était enregistrée : elle a été remplacée |
| `'unchanged'` | La commande enregistrée correspond au SDK : rien n'a été écrit |

## sendAd()

```ts
sendAd(discorads: DiscorAdsClient, interaction: RepliableInteraction): Promise<Result<AdDelivery>>
```

Demande une pub pour le serveur d'une interaction déjà traitée, la poste en message de suivi et la confirme.

| Paramètre | Type | Description |
| --- | --- | --- |
| `discorads` | `DiscorAdsClient` | Votre client DiscorAds |
| `interaction` | `RepliableInteraction` | Une interaction à laquelle votre bot a déjà répondu, ou qu'il a différée |

L'appel se déroule dans cet ordre :

1. Hors d'un serveur, il échoue avec `CHANNEL_NOT_ELIGIBLE`.
2. Il appelle `ads.request()` avec `nsfw` lu dans le salon, et le contexte du serveur lu dans l'interaction : `guildLocale`, et le nom, la description et le nombre de membres quand discord.js a le serveur en cache.
3. Il lance en arrière-plan la suppression des pubs terminées renvoyées par `ads.takeEnded()` : il supprime chaque message avec le jeton du bot et le signale avec `confirmRemoved()`. Un message ou un salon déjà disparu compte comme supprimé. Une suppression qui échoue est laissée à une réponse suivante, et ne fait jamais échouer `sendAd()`.
4. Sans pub, il renvoie la raison.
5. Il poste `ad.message` avec `interaction.followUp()`. Si Discord refuse, il échoue avec `DELIVERY_FAILED`.
6. Il confirme la pub avec les identifiants du message posté, et les renvoie.
{: .steps}

Si la confirmation échoue, le message est déjà posté et le résultat porte le code de la confirmation.

```ts
await interaction.reply(answer);
const result = await sendAd(discorads, interaction);
```

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`AdDelivery`]({{ '/fr/reference/types/' | relative_url }}#addelivery).

## handleInteraction()

```ts
handleInteraction(discorads: DiscorAdsClient, interaction: Interaction): Promise<Result<boolean>>
```

Répond à `/discorads`. `initialize()` l'appelle pour vous ; appelez-la vous-même seulement si vous routez les interactions sans `initialize()`.

| Résultat | Sens |
| --- | --- |
| `{ success: true, data: true }` | L'interaction était `/discorads` sur un serveur, et elle a reçu sa réponse |
| `{ success: true, data: false }` | Toute autre interaction : rien n'a été fait |
| `{ success: false }` avec `DELIVERY_FAILED` | Discord a refusé la réponse |

La réponse est une carte en Components V2, visible du seul membre, en anglais ou en français selon la langue du membre.

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  const handled = await handleInteraction(discorads, interaction);
  if (handled.success && handled.data) return;
  // vos propres commandes
});
```

## discoradsCommand

```ts
const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody
```

La commande `/discorads`, telle qu'envoyée à Discord. Servez-vous-en quand votre bot enregistre lui-même ses commandes.

| Champ | Valeur |
| --- | --- |
| `name` | `discorads` |
| `default_member_permissions` | `'32'` : **Gérer le serveur** |
| `contexts` | `[0]` : serveurs seulement |
| `integration_types` | `[0]` : serveurs qui ont installé le bot |
| Sous-commandes | `status`, `enable`, `disable` |
| Traductions | Descriptions en anglais et en français |

Les administrateurs d'un serveur peuvent ouvrir la commande à d'autres rôles dans **Paramètres du serveur → Intégrations**.
