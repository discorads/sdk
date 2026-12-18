---
ref: discorads-client
permalink: /reference/discorads-client/
redirect_from: /sdk-reference/
title: DiscorAdsClient
description: Entry point of the SDK. Holds the API key and the network settings, and gives access to the ads and to the off switch of each server.
---

```ts
import { DiscorAdsClient } from '@discorads/sdk';
```

## Constructor

```ts
new DiscorAdsClient(options: DiscorAdsClientOptions)
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `apiKey` | `string | undefined` | required | API key of your application, `da_test_…` or `da_live_…` |
| `baseUrl` | `string` | `'https://api.discorads.com'` | Address of the API. Trailing slashes are removed |
| `timeoutMs` | `number` | `2000` | Time after which one request is aborted, in milliseconds |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Function that sends the requests, to replace the network in tests |

The constructor sends no request and never throws. `apiKey` accepts `undefined` so that `process.env.DISCORADS_API_KEY` can be passed as is: every call then fails with `INVALID_API_KEY`, without reaching the network.

```ts
const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
  timeoutMs: 1500,
});
```

## Properties

| Property | Type | What it holds |
| --- | --- | --- |
| `ads` | [`Ads`]({{ '/reference/ads/' | relative_url }}) | `request(guildId)` asks for an ad, `takeEnded(guildId)` hands out the ads that ended |
| `guilds` | [`Guilds`]({{ '/reference/guilds/' | relative_url }}) | `get`, `disable` and `enable` read and flip the off switch of a server |

Every call takes the identifier of the server it is about, such as `interaction.guildId`. The client keeps, per server, the wait set by the API and the ended ads, for its whole lifetime: they hold for every caller, so create one `DiscorAdsClient` per process.

```ts
const result = await discorads.ads.request(interaction.guildId);
await discorads.guilds.disable(interaction.guildId);
```

## me()

```ts
me(): Promise<Result<Application>>
```

Returns the application the API key belongs to, and whether the key is a test or a live key. Use it to check the key when your bot starts.

- **Route:** `GET /sdk/v1/me`
- **Repeated once:** yes, after a network error, a timeout or a `5xx` answer.
- **Fails with:** `INVALID_API_KEY` when the key is missing or wrong, `APPLICATION_DISABLED` when the application is turned off, or one of the [codes any call can return]({{ '/reference/result/' | relative_url }}#codes-any-call-can-return).

```ts
const me = await discorads.me();
if (me.success && me.data.mode === 'live') {
  console.log(`Serving real ads for ${me.data.name}`);
}
```

Resolves to a [`Result`]({{ '/reference/result/' | relative_url }}) of [`Application`]({{ '/reference/types/' | relative_url }}#application).
