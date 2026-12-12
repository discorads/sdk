---
ref: sdk-reference
permalink: /sdk-reference/
title: SDK reference
description: Every class, method and type the package exports.
---

## DiscorAdsClient

```ts
new DiscorAdsClient(options)
```

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `apiKey` | `string` | required | Key of your application |
| `baseUrl` | `string` | `https://api.discorads.com` | Address of the API |
| `timeoutMs` | `number` | `2000` | Longest wait per call |
| `fetch` | `typeof fetch` | global `fetch` | Replacement for tests |

| Method | Returns | Purpose |
| --- | --- | --- |
| `guild(guildId)` | `GuildClient` | Scope calls to one server |
| `me()` | `Result<Application>` | Check the key, read the mode |
| `tags()` | `Result<Tag[]>` | List the topics |

## GuildClient

| Method | Returns | Purpose |
| --- | --- | --- |
| `enable(settings)` | `Result<Guild>` | Turn ads on, or update settings |
| `get()` | `Result<Guild>` | Read the settings |
| `disable()` | `Result<void>` | Turn ads off |
| `requestAd(options?)` | `Result<Ad>` | Ask for an ad to post |

`requestAd` accepts `{ nsfw?: boolean }`.

## Result

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };

interface SdkError {
  code: ErrorCode;
  message: string;
  retryAfterSeconds?: number;
}
```

Codes are listed in [When there is no ad]({{ '/no-ad/' | relative_url }}).

## Types

```ts
interface Ad {
  id: string;
  message: AdMessage;
  sandbox: boolean;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

interface AdDelivery {
  messageId: string;
  channelId: string;
}

interface GuildSettings {
  language: 'en' | 'fr' | 'es' | 'de' | 'it';
  tagIds: string[];
}

interface Guild extends GuildSettings {
  guildId: string;
  enabled: boolean;
}

interface Application {
  id: string;
  name: string;
  mode: 'live' | 'test';
}

interface Tag {
  id: string;
  name: string;
}
```

## Retries and timeouts

- Every call gives up after `timeoutMs`.
- Calls that are safe to repeat are tried once more after a network error, a timeout or a server error.
- `requestAd()` is never repeated: a second attempt could reserve a second ad.
