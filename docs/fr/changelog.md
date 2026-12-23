---
ref: changelog
permalink: /fr/changelog/
title: Journal des versions
description: Ce qui a changé dans chaque version du paquet.
---

## 0.1.0-beta.4

- `sendAd()` prend un troisième argument, `SendAdOptions`. `{ ephemeral: true }` ne montre la pub qu'au membre qui a utilisé le bot, après une commande slash comme après un bouton, un menu déroulant ou un formulaire. Sans lui, la pub reste publique.

## 0.1.0-beta.3

- **Changement cassant :** `GuildClient` et `discorads.guild(id)` disparaissent. Les appels sont rangés par ressource et prennent le serveur qu'ils concernent : `discorads.ads.request(guildId, context)` et `discorads.ads.takeEnded(guildId)` remplacent `guild(id).requestAd()` et `guild(id).takeEndedAds()` ; `discorads.guilds.get(guildId)`, `enable(guildId)` et `disable(guildId)` remplacent les méthodes du même nom. Le délai et les pubs terminées restent gardés par serveur.
- `initialize(discorads, client)`, dans `@discorads/sdk/discordjs`, enregistre la commande `/discorads` dès que le client est prêt et y répond : plus de code d'enregistrement à écrire. La commande n'est écrite que si elle manque ou diffère. `registerCommand: false` laisse l'enregistrement à un bot qui enregistre lui-même `discoradsCommand`.
- `discoradsCommand` déclare `integration_types: [0]` : la commande existe sur les serveurs qui ont installé le bot.
- Nouveau code d'erreur `REGISTRATION_FAILED`.
- `AdMessage` est typé dans la forme de l'API Discord (`AdEmbed`, `AdActionRow`, `AdLinkButton`) : `followUp(ad.message)` et `channel.send(ad.message)` compilent avec discord.js, sans conversion. Une réponse dont le message n'a pas cette forme échoue avec `INVALID_RESPONSE`.
- La dépendance pair discord.js passe à `^14.22.0`, première version avec l'événement `clientReady`.
- `initialize()` supprime en arrière-plan les messages des pubs terminées, dans la minute qui suit leur fin, sans attendre qu'un membre utilise le bot sur leur serveur. Chaque processus ne demande que ses shards (`client.shard`, ou la nouvelle option `shards`) et supprime un message à la fois. `removeEndedAds: false` la désactive.
- **Changement cassant, API HTTP :** les routes des pubs deviennent une collection et ses éléments. `PATCH /sdk/v1/ads/:adId` avec `status` (`delivered`, `removed`, `removal_failed`) remplace `POST /sdk/v1/ads/:adId/delivered` et `/removed` ; `GET /sdk/v1/ads?status=ended` liste les pubs terminées. Une pub qui ne peut plus prendre l'état répond `409`, le nouveau code `CONFLICT`, là où elle répondait `404`.
- `discorads.ads.listEnded(shards?)` liste les pubs terminées de tous les serveurs, ou de certains shards, pour les bots sans discord.js.
- `EndedAd.reportRemovalFailed()` signale un message que Discord refuse de supprimer (`401`, `403`), pour qu'il ne soit plus listé. `sendAd()` signale un tel message au lieu de le retenter à chaque demande, et supprime les pubs terminées une par une.

## 0.1.0-beta.2

- Les messages des pubs terminées sont supprimés. `sendAd` les supprime en arrière-plan, puis les signale à DiscorAds ; une permission manquante ne fait jamais échouer la pub en cours d'envoi. Sans discord.js, `GuildClient.takeEndedAds()` les renvoie, listées par l'API même sans pub à poster, et `EndedAd.confirmRemoved()` signale chacune supprimée.
- `Ad.endsAt` indique la fin d'une pub, avec une clé live.

## 0.1.0-beta.1

- Première version publiée par le workflow de publication. Le code est le même que celui de la 0.1.0-beta.0.

## 0.1.0-beta.0

- Première version du client : demander, poster et confirmer une pub, avec ce que le bot sait du serveur ; désactiver et réactiver les pubs d'un serveur ; lire l'application.
- Les serveurs n'ont plus rien à configurer. DiscorAds reconnaît un serveur à sa langue, son nom, sa description et son nombre de membres, envoyés avec chaque demande de pub. `tags()`, `Tag`, `GuildSettings`, `GuildLanguage` et `/discorads setup` disparaissent ; `enable()` ne prend plus d'argument, `Guild` vaut `{ guildId, enabled, disabledAt }`, et `/discorads` a `status`, `enable` et `disable`.
- Des résultats à la place des exceptions, avec une raison codée pour chaque cas.
- Délai mémorisé par serveur : un bot en délai n'appelle pas l'API.
