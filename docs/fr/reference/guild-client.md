---
ref: guild-client
permalink: /fr/reference/guild-client/
title: GuildClient
description: Les opérations d'un serveur Discord, son interrupteur, ses pubs, et la mémoire que le SDK garde pour lui.
---

```ts
import type { GuildClient } from '@discorads/sdk';

const guild: GuildClient = discorads.guild(guildId);
```

`GuildClient` ne se construit pas directement : [`DiscorAdsClient.guild()`]({{ '/fr/reference/discorads-client/' | relative_url }}#guild) le renvoie, une instance par serveur. Chaque instance garde deux choses en mémoire :

- **Le délai** : la raison et l'heure jusqu'à laquelle l'API a demandé de ne plus demander de pub pour ce serveur.
- **Les pubs terminées** : les pubs que l'API a listées comme terminées dans ses réponses à `requestAd()`, jusqu'à ce que `takeEndedAds()` les remette.

## requestAd()

```ts
requestAd(options?: RequestAdOptions): Promise<Result<Ad>>
```

Demande une pub à poster sur le serveur, en envoyant ce que votre bot sait de lui.

| Paramètre | Type | Description |
| --- | --- | --- |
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

const result = await discorads.guild(interaction.guildId).requestAd({
  nsfw: channel !== null && 'nsfw' in channel && channel.nsfw,
  locale: interaction.guildLocale,
  name: guild?.name,
  description: guild?.description,
  memberCount: guild?.memberCount,
});
```

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`Ad`]({{ '/fr/reference/types/' | relative_url }}#ad). Postez `ad.message`, puis appelez `ad.confirm()` avec l'endroit où il se trouve.

## takeEndedAds()

```ts
takeEndedAds(): EndedAd[]
```

Renvoie les pubs terminées dont votre bot doit supprimer le message, et les oublie : chaque pub n'est remise qu'une fois. L'appel est synchrone et n'envoie aucune requête.

La liste se remplit à partir des réponses à `requestAd()`, qu'elles portent une pub ou non, et seulement avec une clé live. Une pub remise mais non signalée par `confirmRemoved()` est listée à nouveau par l'API dans une réponse suivante : un message que vous n'avez pas pu supprimer revient.

```ts
for (const ended of discorads.guild(guildId).takeEndedAds()) {
  await deleteMessage(ended.channelId, ended.messageId);
  await ended.confirmRemoved();
}
```

Renvoie un tableau d'[`EndedAd`]({{ '/fr/reference/types/' | relative_url }}#endedad), vide quand il n'y a rien à supprimer.

## get()

```ts
get(): Promise<Result<Guild>>
```

Indique si les messages sponsorisés sont activés sur le serveur, et depuis quand ils sont désactivés.

- **Route :** `GET /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

Un serveur que DiscorAds n'a jamais vu est lu comme activé : `{ enabled: true, disabledAt: null }`. Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) de [`Guild`]({{ '/fr/reference/types/' | relative_url }}#guild).

## disable()

```ts
disable(): Promise<Result<void>>
```

Désactive les messages sponsorisés sur le serveur. Dès lors, l'API répond à `requestAd()` pour ce serveur avec `GUILD_NOT_ENABLED`.

- **Route :** `DELETE /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui. Désactiver un serveur déjà désactivé ne change rien.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

## enable()

```ts
enable(): Promise<Result<Guild>>
```

Réactive les messages sponsorisés sur le serveur, et efface le délai que le SDK gardait pour lui : le prochain `requestAd()` atteint l'API.

- **Route :** `PUT /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui. Réactiver un serveur déjà activé ne change rien.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) du nouvel état, un [`Guild`]({{ '/fr/reference/types/' | relative_url }}#guild).

> L'interrupteur d'un serveur est distinct pour les clés de test et les clés live. Voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).
{: .note}
