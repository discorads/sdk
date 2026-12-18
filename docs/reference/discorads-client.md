---
ref: discorads-client
permalink: /reference/discorads-client/
redirect_from: /sdk-reference/
title: DiscorAdsClient
description: Entry point of the SDK. Holds the API key and the network settings, and hands out one GuildClient per server.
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

## guild()

```ts
guild(guildId: string): GuildClient
```

Returns the client of one Discord server.

| Parameter | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifier of the server, such as `interaction.guildId` |

The same `guildId` always returns the same instance, for the lifetime of the `DiscorAdsClient`. The wait set by the API and the ended ads of a server therefore hold for every caller. The call is synchronous and sends no request.

```ts
const guild = discorads.guild(interaction.guildId);
```

Returns a [`GuildClient`]({{ '/reference/guild-client/' | relative_url }}).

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
