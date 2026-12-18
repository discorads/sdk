---
ref: no-ad
permalink: /no-ad/
title: When there is no ad
description: Getting no ad is a regular outcome. The call resolves to a failed result with a code, and your bot carries on.
---

## Try each case

{% include result-explorer.html %}

## Reasons there is no ad

The request went through, but no ad is shown. Your bot has nothing to do.

| Code | Cause | `retryAfterSeconds` |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | An ad was shown on this server less than a minute ago | Seconds until the next ad can show |
| `NO_FILL` | No ad matches this server right now | 15 |
| `GUILD_NOT_ENABLED` | An administrator turned sponsored messages off on this server | When the API sets it |
| `CHANNEL_NOT_ELIGIBLE` | The channel is age-restricted, or the interaction did not happen on a server | — |

While `retryAfterSeconds` runs, the `GuildClient` answers `requestAd()` from memory with the same code, without calling the API.

## Failures

The call failed between your bot, DiscorAds and Discord. Your bot carries on the same way; only the configuration codes, `INVALID_API_KEY` and `APPLICATION_DISABLED`, need your attention.

| Code | Cause |
| --- | --- |
| `INVALID_API_KEY` | The key is missing or wrong |
| `APPLICATION_DISABLED` | Your application was turned off |
| `RATE_LIMITED` | Too many calls; wait `retryAfterSeconds` |
| `INVALID_REQUEST` | The values sent do not match what the API takes |
| `TIMEOUT` | No answer within `timeoutMs`, 2 seconds by default |
| `NETWORK_ERROR` | The API could not be reached |
| `SERVER_ERROR` | The API failed |
| `INVALID_RESPONSE` | The answer could not be read |
| `DELIVERY_FAILED` | `sendAd()` only: Discord refused the message |

[Result and error codes]({{ '/reference/result/' | relative_url }}) gives the full list, with the HTTP status behind each code.

## One check covers every case

```ts
const result = await sendAd(discorads, interaction);
if (!result.success) return;
```

> Log `result.error.code` while you build. In production, a result without an ad needs nothing from your bot.
{: .tip}
