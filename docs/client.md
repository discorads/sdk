---
ref: client
permalink: /client/
title: The client
description: How the SDK is organised, what it keeps in memory, and how every call behaves on the network.
---

## One client, grouped by resource

You create one object, the `DiscorAdsClient`. Its calls are grouped by what they act on, like the routes of the API:

| Call | What it does |
| --- | --- |
| [`discorads.ads.request(guildId, context)`]({{ '/reference/ads/' | relative_url }}#request) | Asks for an ad to post on a server |
| [`discorads.ads.takeEnded(guildId)`]({{ '/reference/ads/' | relative_url }}#takeended) | Hands out the ads that ended on a server, whose message to delete |
| [`discorads.ads.listEnded(shards)`]({{ '/reference/ads/' | relative_url }}#listended) | Lists the ads that ended on the servers of some shards |
| [`discorads.guilds.get(guildId)`]({{ '/reference/guilds/' | relative_url }}#get) | Reads whether sponsored messages are on for a server |
| [`discorads.guilds.disable(guildId)`]({{ '/reference/guilds/' | relative_url }}#disable), [`enable(guildId)`]({{ '/reference/guilds/' | relative_url }}#enable) | Turns them off, and back on |
| [`discorads.me()`]({{ '/reference/discorads-client/' | relative_url }}#me) | Reads the application of the API key |

Every call about a server takes its identifier, `interaction.guildId` with discord.js. There is nothing to create or keep per server.

## One instance per process

Create the client once, when your bot starts, and import it wherever you need it. Each instance keeps its own memory:

- **The wait.** The answer to an ad request may carry `retryAfterSeconds`, the time before the next ad on that server: up to 60 seconds after an ad, 15 seconds when there is none. Until then, `ads.request()` answers from memory with the same reason, without calling the API.
- **The ended ads.** The answers to `ads.request()` list the ads whose message should be deleted. They are kept, per server, until `ads.takeEnded()` hands them out.

Two instances, or two processes such as the shards of a large bot, do not share this memory. That stays correct: the API applies the pace itself and lists the ended ads to every process that asks for the server. The memory only saves calls.

## Results instead of exceptions

No method of the SDK throws, and no promise it returns rejects. Each one resolves to a `Result`, a union you narrow on `success`:

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };
```

```ts
const result = await discorads.ads.request(guildId);

if (!result.success) {
  console.debug(result.error.code, result.error.retryAfterSeconds);
  return;
}
result.data.message; // narrowed to Ad
```

`error.code` is one of a closed list of codes, so a `switch` on it is exhaustive. Getting no ad is a regular outcome, not an error: [When there is no ad]({{ '/no-ad/' | relative_url }}) lists those cases, and [Result and error codes]({{ '/reference/result/' | relative_url }}) lists every code.

## Timeouts and retries

Every request is aborted after `timeoutMs`, 2000 ms by default. A request that may be repeated without effect is tried a second time after a network error, a timeout or a `5xx` answer:

| Call | Repeated once | Longest wait |
| --- | --- | --- |
| `ads.request()` | No: a second attempt could reserve a second ad | `timeoutMs` |
| `me()`, `guilds.get()`, `guilds.enable()`, `guilds.disable()` | Yes | 2 × `timeoutMs` |
| `Ad.confirm()`, `EndedAd.confirmRemoved()` | Yes | 2 × `timeoutMs` |

Other failures are returned at once: a `4xx` answer is never retried.

## Validation

The SDK checks what crosses the network in both directions:

- A body that does not match what the endpoint takes fails with `INVALID_REQUEST`, and no request is sent.
- An answer that does not match what the endpoint returns fails with `INVALID_RESPONSE`.
- A server context text longer than the API accepts is cut before it is sent, without splitting a character: 16 characters for the locale, 100 for the name, 1000 for the description.

## Testing your bot

The `fetch` and `baseUrl` options replace the network layer. Point them at a local server, or pass a function that answers like the API:

```ts
const discorads = new DiscorAdsClient({
  apiKey: 'da_test_local',
  fetch: async () => Response.json({ ad: null, reason: 'NO_FILL', retryAfterSeconds: 15 }),
});
```

For tests against the real API, use a test key: see [Sandbox]({{ '/sandbox/' | relative_url }}).

## The life of an ad

1. **Request.** `ads.request()` sends what your bot knows about the server and returns an `Ad`, or a reason there is none.
2. **Post.** Your bot posts `ad.message` unchanged, as its own message.
3. **Confirm.** `ad.confirm()` tells DiscorAds where the message is. An ad not confirmed within two minutes is cancelled and its budget goes back to the advertiser.
4. **End.** At `ad.endsAt`, the ad ends and its clicks are no longer paid.
5. **Delete.** `ads.listEnded()` lists it as ended within a minute, and so do the next answers for that server, through `ads.takeEnded()`. Your bot deletes the message, then calls `confirmRemoved()`.
{: .steps}

`sendAd()` from `@discorads/sdk/discordjs` runs the first three steps, and `initialize()` the last one, in the background. [Show an ad]({{ '/show-an-ad/' | relative_url }}) details each call.
