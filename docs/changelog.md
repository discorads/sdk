---
ref: changelog
permalink: /changelog/
title: Changelog
description: What changed in each version of the package.
---

## 0.1.0-beta.2

- The messages of ended ads are deleted. `sendAd` deletes them in the background, then reports them to DiscorAds; a missing permission never makes the ad being posted fail. Without discord.js, `GuildClient.takeEndedAds()` returns them, listed by the API even when there is no ad to post, and `EndedAd.confirmRemoved()` reports each one deleted.
- `Ad.endsAt` tells when an ad ends, with a live key.

## 0.1.0-beta.1

- First version published by the release workflow. The code is the same as in 0.1.0-beta.0.

## 0.1.0-beta.0

- First version of the client: request, post and confirm an ad, with what the bot knows about the server; turn ads off and back on for a server; read the application.
- Servers need no setup. DiscorAds recognises a server from its locale, name, description and member count, sent with each ad request. `tags()`, `Tag`, `GuildSettings`, `GuildLanguage` and `/discorads setup` are gone; `enable()` takes no argument, `Guild` is `{ guildId, enabled, disabledAt }`, and `/discorads` has `status`, `enable` and `disable`.
- Results instead of exceptions, with a coded reason for every case.
- Cooldown remembered per server, so a bot on cooldown does not call the API.
