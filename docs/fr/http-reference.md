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
| `GET` | `/sdk/v1/tags` | Thèmes proposés à l'administrateur |
| `PUT` | `/sdk/v1/guilds/:guildId` | Activer les pubs ou mettre à jour les réglages |
| `GET` | `/sdk/v1/guilds/:guildId` | Lire les réglages |
| `DELETE` | `/sdk/v1/guilds/:guildId` | Désactiver les pubs |
| `POST` | `/sdk/v1/guilds/:guildId/ads` | Demander une pub |
| `POST` | `/sdk/v1/ads/:adId/delivered` | Confirmer qu'une pub a été postée |

## Demander une pub

```http
POST /sdk/v1/guilds/123456789012345678/ads
Authorization: Bearer da_test_xxx
Content-Type: application/json

{}
```

Une pub est disponible :

```json
{
  "ad": {
    "id": "ad_8f2c",
    "sandbox": false,
    "message": { "embeds": [], "components": [] }
  },
  "retryAfterSeconds": 1800
}
```

Pas de pub, ce qui reste un `200` :

```json
{ "ad": null, "reason": "COOLDOWN_ACTIVE", "retryAfterSeconds": 1140 }
```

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
| `404` | Serveur ou pub inconnus |
| `429` | Trop d'appels ; lisez l'en-tête `Retry-After` |
