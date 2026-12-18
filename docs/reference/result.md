---
ref: result
permalink: /reference/result/
title: Result
description: Every call resolves to a Result instead of throwing. When it fails, its error carries one of the codes on this page.
---

```ts
import type { ErrorCode, NoAdReason, Result, SdkError } from '@discorads/sdk';
```

## Result

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };
```

Every asynchronous call of the SDK resolves to a `Result`, and none rejects. Narrow it on `success`:

```ts
const result = await discorads.me();
if (!result.success) {
  return handle(result.error);
}
result.data; // Application
```

## SdkError

```ts
interface SdkError {
  code: ErrorCode;
  message: string;
  retryAfterSeconds?: number;
}
```

| Property | Type | Description |
| --- | --- | --- |
| `code` | `ErrorCode` | Why the call did not succeed. Stable: branch on it |
| `message` | `string` | Description in English, for your logs. Its wording may change between versions |
| `retryAfterSeconds` | `number` | Seconds to wait before trying again, when the API or the SDK knows it |

## Codes any call can return

| Code | Cause |
| --- | --- |
| `INVALID_API_KEY` | No key was given to the client, and nothing was sent; or the API answered `401` |
| `APPLICATION_DISABLED` | Your application was turned off: the API answered `403` |
| `INVALID_REQUEST` | The values given do not match what the API takes, and nothing was sent; or the API answered `400` |
| `NOT_FOUND` | The API answered `404`, for instance to `ad.confirm()` on an ad your application was never served |
| `CONFLICT` | The API answered `409`: the ad can no longer take that state, for instance `confirmRemoved()` on an ad still running |
| `RATE_LIMITED` | Too many calls: the API answered `429` |
| `TIMEOUT` | No answer within `timeoutMs` |
| `NETWORK_ERROR` | The API could not be reached |
| `SERVER_ERROR` | The API answered with a `5xx` status |
| `INVALID_RESPONSE` | The answer is not JSON, does not match the expected shape, or has an unexpected status |

A code that comes from an HTTP status carries `retryAfterSeconds` when the answer has a `Retry-After` header, as `429` answers do.

## Reasons there is no ad

`ads.request()` and `sendAd()` fail with one of these codes when the request went through but no ad is shown. They are regular outcomes: your bot has nothing to do. They form the type `NoAdReason`.

| Code | Cause | `retryAfterSeconds` |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | An ad was shown on this server less than a minute ago | Seconds until the next ad can show |
| `NO_FILL` | No ad matches this server right now | 15, set by the API |
| `GUILD_NOT_ENABLED` | An administrator turned sponsored messages off on this server | When the API sets it |
| `CHANNEL_NOT_ELIGIBLE` | The channel is age-restricted, or the interaction did not happen on a server | — |

## Codes of the discord.js adapter

| Code | Returned by | Cause |
| --- | --- | --- |
| `DELIVERY_FAILED` | `sendAd()`, `handleInteraction()` | Discord refused the message, for instance for a missing permission or an expired interaction |
| `REGISTRATION_FAILED` | `initialize()`, through `onCommandRegistration` | Discord refused to read or write the `/discorads` command |

## Handling codes

`ErrorCode` is a closed union of strings, so TypeScript checks a `switch` on it:

```ts
const result = await discorads.ads.request(guildId);
if (!result.success) {
  switch (result.error.code) {
    case 'INVALID_API_KEY':
    case 'APPLICATION_DISABLED':
      logger.error(result.error.message);
      break;
    default:
      break;
  }
}
```

In production, the codes that call for action on your side point at your configuration: `INVALID_API_KEY`, `APPLICATION_DISABLED` and `REGISTRATION_FAILED`. The others resolve on their own.
