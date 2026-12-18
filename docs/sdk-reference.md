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

## GuildClient

| Method | Returns | Purpose |
| --- | --- | --- |
| `get()` | `Result<Guild>` | Read whether ads are on |
| `disable()` | `Result<void>` | Turn ads off |
| `enable()` | `Result<Guild>` | Turn ads back on |
| `requestAd(options?)` | `Result<Ad>` | Ask for an ad to post |
| `takeEndedAds()` | `EndedAd[]` | The ended ads whose message to delete, each handed out once |

`requestAd` accepts `RequestAdOptions`: the server context, sent to DiscorAds, and `nsfw`, which stays in the SDK. A text longer than the API takes is cut before it is sent. See [Servers and their off switch]({{ '/server-off-switch/' | relative_url }}).

`takeEndedAds` returns the ads the API listed as ended in its answers to `requestAd`, with or without an ad to post. Delete each message, then call `confirmRemoved()`. See [Delete the ads that ended]({{ '/show-an-ad/' | relative_url }}).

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
  endsAt?: string;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

interface EndedAd extends AdDelivery {
  id: string;
  confirmRemoved(): Promise<Result<void>>;
}

interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

interface AdDelivery {
  messageId: string;
  channelId: string;
}

interface Guild {
  guildId: string;
  enabled: boolean;
  disabledAt: string | null;
}

interface GuildContext {
  locale?: string;
  name?: string;
  description?: string | null;
  memberCount?: number;
}

interface RequestAdOptions extends GuildContext {
  nsfw?: boolean;
}

interface Application {
  id: string;
  name: string;
  mode: 'live' | 'test';
}
```

## discord.js helpers

Imported from `@discorads/sdk/discordjs`.

| Export | Purpose |
| --- | --- |
| `sendAd(discorads, interaction)` | Ask for an ad with the server context, post it as a follow-up, confirm it. Deletes the ads that ended in the background. Returns `Result<AdDelivery>` |
| `initialize(discorads, client, options?)` | Registers `/discorads` once the client is ready, writing it only when it differs, and answers it. Returns nothing |
| `discoradsCommand` | The `/discorads` command, for a bot that registers its commands itself: `status`, `enable`, `disable` |
| `handleInteraction(discorads, interaction)` | Answers `/discorads`. Returns `Result<boolean>`, `false` for any other interaction |

`initialize` accepts `InitializeOptions`:

| Option | Type | Default | Purpose |
| --- | --- | --- | --- |
| `registerCommand` | `boolean` | `true` | `false` when your bot registers `discoradsCommand` itself |
| `onCommandRegistration` | `(result: Result<CommandRegistration>) => void` | none | Called once the registration is done: `'created'`, `'updated'`, `'unchanged'`, or `REGISTRATION_FAILED` |

## Retries and timeouts

- Every call gives up after `timeoutMs`.
- Calls that are safe to repeat are tried once more after a network error, a timeout or a server error.
- `requestAd()` is never repeated: a second attempt could reserve a second ad.
