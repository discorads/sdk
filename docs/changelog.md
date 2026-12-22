---
ref: changelog
permalink: /changelog/
title: Changelog
description: What changed in each version of the package.
---

## 0.1.0-beta.4

- `sendAd()` takes a third argument, `SendAdOptions`. `{ ephemeral: true }` shows the ad only to the member who used the bot, after a slash command as after a button, a select menu or a modal. Without it, the ad stays public.

## 0.1.0-beta.3

- **Breaking:** `GuildClient` and `discorads.guild(id)` are gone. The calls are grouped by resource and take the server they are about: `discorads.ads.request(guildId, context)` and `discorads.ads.takeEnded(guildId)` replace `guild(id).requestAd()` and `guild(id).takeEndedAds()`; `discorads.guilds.get(guildId)`, `enable(guildId)` and `disable(guildId)` replace the methods of the same name. The wait and the ended ads are still kept per server.
- `initialize(discorads, client)` from `@discorads/sdk/discordjs` registers the `/discorads` command once the client is ready and answers it: no registration code to write. The command is written only when it is missing or differs. `registerCommand: false` leaves the registration to a bot that registers `discoradsCommand` itself.
- `discoradsCommand` declares `integration_types: [0]`: the command exists on servers that installed the bot.
- New error code `REGISTRATION_FAILED`.
- `AdMessage` is typed in the shape of the Discord API (`AdEmbed`, `AdActionRow`, `AdLinkButton`): `followUp(ad.message)` and `channel.send(ad.message)` compile with discord.js, with no cast. An answer whose message does not have that shape fails with `INVALID_RESPONSE`.
- The discord.js peer dependency moves to `^14.22.0`, the first version with the `clientReady` event.
- `initialize()` deletes the messages of ended ads in the background, within a minute of their end, without waiting for a member to use the bot on their server. Each process asks only for its shards (`client.shard`, or the new `shards` option) and deletes one message at a time. `removeEndedAds: false` turns it off.
- **Breaking, HTTP API:** the ad routes are a collection and its items. `PATCH /sdk/v1/ads/:adId` with `status` (`delivered`, `removed`, `removal_failed`) replaces `POST /sdk/v1/ads/:adId/delivered` and `/removed`; `GET /sdk/v1/ads?status=ended` lists the ended ads. An ad that can no longer take the state answers `409`, the new code `CONFLICT`, where it answered `404`.
- `discorads.ads.listEnded(shards?)` lists the ended ads of every server, or of some shards, for bots without discord.js.
- `EndedAd.reportRemovalFailed()` reports a message Discord refuses to delete (`401`, `403`), so that it is no longer listed. `sendAd()` reports such a message instead of trying it again at each request, and deletes the ended ads one at a time.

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
