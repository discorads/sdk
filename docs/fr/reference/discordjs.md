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

Elle fait trois choses :

1. Elle écoute `interactionCreate` et répond à `/discorads` avec `handleInteraction()`. Les autres interactions sont laissées à vos écouteurs.
2. Dès que le client est prêt, sur `clientReady` ou tout de suite s'il l'est déjà, elle enregistre `/discorads` comme commande globale de votre application. Elle lit les commandes de l'application avec leurs traductions et n'écrit `/discorads` que s'il manque ou diffère de `discoradsCommand`. Vos autres commandes ne sont pas touchées.
3. Dès que le client est prêt, elle supprime en arrière-plan les messages des pubs terminées : voir [Les pubs terminées en arrière-plan](#les-pubs-terminées-en-arrière-plan).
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
| `removeEndedAds` | `boolean` | `true` | `false` pour supprimer vous-même les messages des pubs terminées, avec [`ads.listEnded()`]({{ '/fr/reference/ads/' | relative_url }}#listended) |
| `shards` | [`Shards`]({{ '/fr/reference/types/' | relative_url }}#shards) | `client.shard` | Les shards que tient ce processus, quand `client.shard` ne les donne pas, par exemple avec des clusters |

## Les pubs terminées en arrière-plan

Une pub se termine à son `endsAt`, ou plus tôt quand sa campagne n'a plus de budget ou s'arrête. Son message doit alors quitter le salon, même si plus aucun membre n'utilise votre bot sur ce serveur.

Dès que le client est prêt, `initialize()` demande à DiscorAds les pubs terminées des serveurs que tient ce processus, puis à nouveau chaque fois que l'API le dit, toutes les 60 secondes :

1. La première demande attend un temps au hasard, jusqu'à une minute, pour que les processus d'un gros bot ne demandent pas tous en même temps.
2. Elle envoie les shards du processus : `client.shard.ids` et `client.shard.count` quand un `ShardingManager` l'a lancé, l'option `shards` sinon. Un processus qui tient tous les serveurs n'en envoie aucun.
3. Elle supprime les messages un par un, répartis sur le temps qui reste avant la demande suivante, avec le client REST de votre bot. DiscorAds liste au plus 300 pubs par minute pour tout le bot, partagées entre ses processus : les suppressions n'utilisent qu'une petite part des 50 requêtes par seconde que Discord accorde à un bot.
4. Elle signale chaque message supprimé avec `confirmRemoved()`. Un message ou un salon déjà disparu compte comme supprimé.
5. Quand Discord refuse la suppression (`401` ou `403` : le bot n'a plus accès au salon ou a quitté le serveur), elle signale le message avec `reportRemovalFailed()`. DiscorAds ne le liste plus, et le bot ne redemande jamais : Discord bloque un bot qui envoie trop de requêtes refusées.
6. Tout autre échec, comme un `429` ou une erreur de Discord, ne signale rien : la pub revient dans la liste suivante.
{: .steps}

Elle s'arrête dès que le client n'est plus prêt. Avec discord-hybrid-sharding, passez les shards du cluster :

```ts
initialize(discorads, client, {
  shards: { ids: client.cluster.shardList, count: client.cluster.info.TOTAL_SHARDS },
});
```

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
3. Il lance en arrière-plan la suppression des pubs terminées renvoyées par `ads.takeEnded()`, une par une, [comme `initialize()`](#les-pubs-terminées-en-arrière-plan) : un message supprimé est signalé avec `confirmRemoved()`, un message refusé avec `reportRemovalFailed()`, et tout autre échec est laissé à une liste suivante. Cela ne fait jamais échouer `sendAd()`.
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
