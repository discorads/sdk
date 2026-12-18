---
ref: guilds
permalink: /reference/guilds/
title: discorads.guilds
description: The off switch of each server - read it, turn sponsored messages off and back on. Reached as discorads.guilds.
---

```ts
await discorads.guilds.disable(guildId);
```

`discorads.guilds` is created by the [`DiscorAdsClient`]({{ '/reference/discorads-client/' | relative_url }}); you never construct it. Every call takes the identifier of the server it is about. The `/discorads` command of the [discord.js adapter]({{ '/reference/discordjs/' | relative_url }}) calls it for you; call it yourself from your own command or dashboard.

## get()

```ts
get(guildId: string): Promise<Result<Guild>>
```

Reads whether sponsored messages are on for a server, and since when they are off.

- **Route:** `GET /sdk/v1/guilds/:guildId`
- **Repeated once:** yes.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

A server DiscorAds has never seen reads as on: `{ enabled: true, disabledAt: null }`. Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`Guild`]({{ '/reference/types/' | relative_url }}#guild).

## disable()

```ts
disable(guildId: string): Promise<Result<void>>
```

Turns sponsored messages off for a server. From then on, the API answers `ads.request()` for this server with `GUILD_NOT_ENABLED`.

- **Route:** `DELETE /sdk/v1/guilds/:guildId`
- **Repeated once:** yes. Turning off a server that is already off changes nothing.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

## enable()

```ts
enable(guildId: string): Promise<Result<Guild>>
```

Turns sponsored messages back on for a server, and clears the wait the SDK kept for it, so the next `ads.request()` reaches the API.

- **Route:** `PUT /sdk/v1/guilds/:guildId`
- **Repeated once:** yes. Turning on a server that is already on changes nothing.
- **Fails with:** one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of the new state, a [`Guild`]({{ '/reference/types/' | relative_url }}#guild).

> The off switch of a server is separate for test and live keys. See [Sandbox]({{ '/sandbox/' | relative_url }}).
{: .note}
