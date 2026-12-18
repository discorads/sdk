---
ref: ads
permalink: /fr/reference/ads/
redirect_from: /fr/reference/guild-client/
title: discorads.ads
description: Demander une pub pour un serveur, et récupérer ou lister les pubs terminées. Accessible par discorads.ads.
---

```ts
const result = await discorads.ads.request(guildId, context);
const ended = discorads.ads.takeEnded(guildId);
```

`discorads.ads` est créé par le [`DiscorAdsClient`]({{ '/fr/reference/discorads-client/' | relative_url }}) : vous ne le construisez jamais. Chaque appel prend l'identifiant du serveur qu'il concerne. Pour chaque serveur, il garde deux choses en mémoire :

- **Le délai** : la raison et l'heure jusqu'à laquelle l'API a demandé de ne plus demander de pub sur ce serveur.
- **Les pubs terminées** : les pubs que l'API a listées comme terminées dans ses réponses à `request()`, jusqu'à ce que `takeEnded()` les remette.

## request()

```ts
request(guildId: string, options?: RequestAdOptions): Promise<Result<Ad>>
```

Demande une pub à poster sur un serveur, en envoyant ce que votre bot sait de lui.

| Paramètre | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifiant du serveur, par exemple `interaction.guildId` |
| `options.nsfw` | `boolean` | `true` dans un salon réservé aux adultes. Reste dans le SDK : la demande n'est pas envoyée |
| `options.locale` | `string` | Langue du serveur, par exemple `interaction.guildLocale`. Coupée à 16 caractères |
| `options.name` | `string` | Nom du serveur. Coupé à 100 caractères |
| `options.description` | `string | null` | Description du serveur. Coupée à 1000 caractères |
| `options.memberCount` | `number` | Nombre de membres du serveur |

Chaque option est facultative. DiscorAds reconnaît le serveur à partir de son contexte : passez ce que discord.js a en cache. Voir [Ce que le SDK envoie sur un serveur]({{ '/fr/server-off-switch/' | relative_url }}#ce-que-le-sdk-envoie-sur-un-serveur).

L'appel se déroule dans cet ordre :

1. Avec `nsfw: true`, il échoue avec `CHANNEL_NOT_ELIGIBLE`, sans requête.
2. Tant qu'un délai court pour le serveur, il échoue avec la raison du délai et les secondes restantes dans `retryAfterSeconds`, sans requête.
3. Sinon il envoie `POST /sdk/v1/guilds/:guildId/ads`. Il garde les pubs terminées listées dans la réponse et le délai qu'elle fixe, puis renvoie la pub ou la raison de son absence.
{: .steps}

- **Répété une fois :** jamais. Une seconde tentative pourrait réserver une seconde pub.
- **Échoue avec :** une [raison de l'absence de pub]({{ '/fr/no-ad/' | relative_url }}) (`COOLDOWN_ACTIVE`, `NO_FILL`, `GUILD_NOT_ENABLED`, `CHANNEL_NOT_ELIGIBLE`), ou l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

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

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`Ad`]({{ '/fr/reference/types/' | relative_url }}#ad). Postez `ad.message`, puis appelez `ad.confirm()` avec l'endroit où il est parti.

## takeEnded()

```ts
takeEnded(guildId: string): EndedAd[]
```

Renvoie les pubs terminées d'un serveur dont votre bot doit supprimer le message, et les oublie : chaque pub n'est remise qu'une fois. L'appel est synchrone et n'envoie aucune requête.

La liste se remplit à partir des réponses à `request()` pour ce serveur, qu'elles portent une pub ou non, et seulement avec une clé live. Une pub remise mais non signalée par `confirmRemoved()` est listée à nouveau par l'API dans une réponse suivante : un message que vous n'avez pas pu supprimer revient.

```ts
for (const ended of discorads.ads.takeEnded(guildId)) {
  if (await deleteMessage(ended.channelId, ended.messageId)) {
    await ended.confirmRemoved();
  }
}
```

Renvoie un tableau d'[`EndedAd`]({{ '/fr/reference/types/' | relative_url }}#endedad), vide quand il n'y a rien à supprimer. [Afficher une pub]({{ '/fr/show-an-ad/' | relative_url }}#supprimer-les-pubs-terminées) montre comment supprimer le message avec discord.js.

## listEnded()

```ts
listEnded(shards?: Shards): Promise<Result<EndedAds>>
```

Liste les pubs terminées dont le message est encore sur Discord, sur tous les serveurs de votre bot ou sur ceux de certains shards, sans attendre une demande de pub. Avec discord.js, `initialize()` l'appelle pour vous chaque minute ; appelez-la vous-même seulement avec une autre bibliothèque, ou avec `removeEndedAds: false`.

| Paramètre | Type | Description |
| --- | --- | --- |
| `shards` | [`Shards`]({{ '/fr/reference/types/' | relative_url }}#shards) | Les shards que tient ce processus. Omettez-le quand le processus tient tous les serveurs |

Elle envoie `GET /sdk/v1/ads?status=ended`, avec `shards` et `shardCount` quand vous passez des shards. DiscorAds trouve le shard de chaque serveur avec la formule de Discord, `(guild_id >> 22) % count`, et liste au plus 300 pubs par minute pour tout le bot, partagées entre ses processus au prorata de leurs shards.

- **Répété une fois :** oui.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer). Une clé de test reçoit toujours une liste vide.

```ts
const listed = await discorads.ads.listEnded({ ids: [0, 1], count: 16 });
if (listed.success) {
  for (const ended of listed.data.ads) {
    const outcome = await deleteMessage(ended.channelId, ended.messageId);
    if (outcome === 'deleted') await ended.confirmRemoved();
    if (outcome === 'refused') await ended.reportRemovalFailed();
  }
}
```

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`EndedAds`]({{ '/fr/reference/types/' | relative_url }}#endedads). Répartissez les suppressions sur `retryAfterSeconds`, puis redemandez. Signalez une suppression que Discord refuse (`401`, `403`) avec `reportRemovalFailed()`, et ne la retentez jamais : Discord bloque un bot qui envoie trop de requêtes refusées.
