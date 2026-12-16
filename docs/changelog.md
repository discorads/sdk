---
ref: changelog
permalink: /changelog/
title: Changelog
description: What changed in each version of the package.
---

## 0.1.0-beta.1

- First version published by the release workflow. The code is the same as in 0.1.0-beta.0.

## 0.1.0-beta.0

- First version of the client: request, post and confirm an ad, with what the bot knows about the server; turn ads off and back on for a server; read the application.
- Servers need no setup. DiscorAds recognises a server from its locale, name, description and member count, sent with each ad request. `tags()`, `Tag`, `GuildSettings`, `GuildLanguage` and `/discorads setup` are gone; `enable()` takes no argument, `Guild` is `{ guildId, enabled, disabledAt }`, and `/discorads` has `status`, `enable` and `disable`.
- Results instead of exceptions, with a coded reason for every case.
- Cooldown remembered per server, so a bot on cooldown does not call the API.
