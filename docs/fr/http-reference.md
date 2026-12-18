---
ref: http-reference
permalink: /fr/http-reference/
title: API HTTP
description: Les routes derrière le SDK, pour les bots écrits dans un autre langage.
---

## Bases

- Adresse : `https://api.discorads.com`
- Authentification : `Authorization: Bearer <votre clé>`
- Les corps et les réponses sont en JSON.

> Ces routes ouvrent avec la bêta privée. D'ici là, elles ne répondent pas.
{: .warning}

## Routes

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| `GET` | `/sdk/v1/me` | Application et mode de la clé |
| `GET` | `/sdk/v1/guilds/:guildId` | Savoir si les pubs sont activées |
| `DELETE` | `/sdk/v1/guilds/:guildId` | Désactiver les pubs |
| `PUT` | `/sdk/v1/guilds/:guildId` | Réactiver les pubs |
| `POST` | `/sdk/v1/guilds/:guildId/ads` | Demander une pub |
| `POST` | `/sdk/v1/ads/:adId/delivered` | Confirmer qu'une pub a été postée |
| `GET` | `/sdk/v1/ads/ended` | Lister les pubs terminées des serveurs de certains shards |
| `POST` | `/sdk/v1/ads/:adId/removed` | Signaler supprimé le message d'une pub terminée |
| `POST` | `/sdk/v1/ads/:adId/removal-failed` | Signaler impossible à supprimer le message d'une pub terminée |

## Demander une pub

```http
POST /sdk/v1/guilds/123456789012345678/ads
Authorization: Bearer da_test_xxx
Content-Type: application/json

{
  "locale": "fr",
  "name": "Quiz Night",
  "description": "Trivia every Friday",
  "memberCount": 1234
}
```

Chaque champ du corps est facultatif, et le corps lui-même peut être omis. Tout autre champ est refusé avec un `400`.

| Champ | Type | Limite |
| --- | --- | --- |
| `locale` | chaîne | 16 caractères |
| `name` | chaîne | 100 caractères |
| `description` | chaîne ou `null` | 1000 caractères |
| `memberCount` | entier | 0 ou plus |

Une pub est disponible :

```json
{
  "ad": {
    "id": "ad_8f2c",
    "sandbox": false,
    "message": { "embeds": [], "components": [] },
    "endsAt": "2026-12-17T11:00:00.000Z"
  },
  "retryAfterSeconds": 60,
  "endedAds": [
    { "id": "ad_71d0", "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
  ]
}
```

Pas de pub, ce qui reste un `200` :

```json
{ "ad": null, "reason": "COOLDOWN_ACTIVE", "retryAfterSeconds": 42 }
```

`retryAfterSeconds` dit combien de temps attendre avant de redemander une pub pour ce serveur : jusqu'à 60 secondes après une pub, 15 secondes quand il n'y en a aucune à afficher (`NO_FILL`).

`endsAt` est la fin de la pub ; la pub du bac à sable n'en a pas. `endedAds` liste les pubs de votre bot terminées sur ce serveur dont le message n'a pas encore été signalé supprimé, 20 au plus par réponse. Les deux ne viennent qu'avec une clé live, et `endedAds` vient avec ou sans pub.

## Désactiver et réactiver les pubs

`DELETE /sdk/v1/guilds/:guildId` répond `204`. `PUT /sdk/v1/guilds/:guildId` ne prend pas de corps. Les deux peuvent être répétés. `GET` et `PUT` répondent l'état du serveur :

```json
{ "guildId": "123456789012345678", "enabled": false, "disabledAt": "2026-12-01T10:00:00.000Z" }
```

Un serveur que DiscorAds n'a jamais vu répond `200` avec `"enabled": true` et `"disabledAt": null`.

## Confirmer

```http
POST /sdk/v1/ads/ad_8f2c/delivered

{ "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
```

## Signaler un message supprimé

Une fois supprimé le message d'une pub listée dans `endedAds`, signalez-le pour qu'il quitte la liste. La route répond `204`, ne prend pas de corps et peut être répétée. Une pub encore en cours répond `404`.

```http
POST /sdk/v1/ads/ad_71d0/removed
```

## Lister les pubs terminées

Liste les pubs terminées dont le message est encore sur Discord, sans attendre une demande de pub sur leur serveur. Appelez-la chaque minute, depuis chaque processus de votre bot.

```http
GET /sdk/v1/ads/ended?shards=0,1&shardCount=16
```

| Paramètre | Description |
| --- | --- |
| `shards` | Les shards que tient ce processus, séparés par des virgules, chacun inférieur à `shardCount` |
| `shardCount` | Le nombre de shards du bot |

Envoyez les deux ou aucun ; sans eux, tous les serveurs de votre application sont listés. Le shard d'un serveur vaut `(guild_id >> 22) % shardCount`, la formule de Discord.

```json
{
  "endedAds": [
    { "id": "ad_6a1f", "messageId": "1300000000000000000", "channelId": "1200000000000000000" }
  ],
  "retryAfterSeconds": 60
}
```

Au plus 300 pubs par minute sont listées pour tout le bot, partagées entre ses processus au prorata de leurs shards. Répartissez les suppressions sur `retryAfterSeconds`, puis redemandez. Une clé de test reçoit toujours une liste vide.

## Signaler un message impossible à supprimer

Quand Discord refuse de supprimer le message d'une pub terminée (`401`, `403` : le bot n'a plus accès au salon ou a quitté le serveur), signalez-le pour qu'il quitte les deux listes. Ne retentez pas la suppression : Discord bloque un bot qui envoie trop de requêtes refusées. La route répond `204`, ne prend pas de corps et peut être répétée. Une pub encore en cours répond `404`.

```http
POST /sdk/v1/ads/ad_71d0/removal-failed
```

## Statuts d'erreur

| Statut | Signification |
| --- | --- |
| `400` | La requête est mal formée |
| `401` | La clé est absente ou fausse |
| `403` | L'application a été désactivée |
| `404` | Pub inconnue |
| `429` | Trop d'appels ; lisez l'en-tête `Retry-After` |
