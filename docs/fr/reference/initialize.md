---
ref: initialize
permalink: /fr/reference/initialize/
redirect_from: /fr/reference/discordjs/
title: initialize()
description: Relie le SDK à un client discord.js. Appelez-la une fois, avant ou après client.login().
---

```ts
import { initialize, type InitializeOptions, type CommandRegistration } from '@discorads/sdk/discordjs';
```

L'adaptateur demande discord.js 14.22 ou plus, déclaré comme dépendance pair facultative. Il n'importe discord.js que pour ses types.

```ts
initialize(discorads: DiscorAdsClient, client: Client, options?: InitializeOptions): void
```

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
| `shards` | [`Shards`]({{ '/fr/reference/ad/' | relative_url }}#shards) | `client.shard` | Les shards que tient ce processus, quand `client.shard` ne les donne pas, par exemple avec des clusters |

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
