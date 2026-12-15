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
    "message": { "embeds": [], "components": [] }
  },
  "retryAfterSeconds": 60
}
```

Pas de pub, ce qui reste un `200` :

```json
{ "ad": null, "reason": "COOLDOWN_ACTIVE", "retryAfterSeconds": 42 }
```

`retryAfterSeconds` dit combien de temps attendre avant de redemander une pub pour ce serveur : jusqu'à 60 secondes après une pub, 15 secondes quand il n'y en a aucune à afficher (`NO_FILL`).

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

## Statuts d'erreur

| Statut | Signification |
| --- | --- |
| `400` | La requête est mal formée |
| `401` | La clé est absente ou fausse |
| `403` | L'application a été désactivée |
| `404` | Pub inconnue |
| `429` | Trop d'appels ; lisez l'en-tête `Retry-After` |
