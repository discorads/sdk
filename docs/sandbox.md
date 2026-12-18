---
ref: sandbox
permalink: /sandbox/
title: Sandbox
description: Build and test your integration with sample ads. Nothing is billed and no advertiser is involved.
---

## Test and live keys

| Key | Prefix | `me().mode` | What `requestAd()` returns |
| --- | --- | --- | --- |
| Test | `da_test_` | `'test'` | A sample ad, unless ads are off on the server |
| Live | `da_live_` | `'live'` | Real ads, on servers where they are not turned off |

Test and live data are kept apart.

> A server has one [off switch]({{ '/server-off-switch/' | relative_url }}) for test keys and another for live keys. Turning ads off with a test key leaves real ads on, and the other way round.
{: .note}

## Recognise a sample ad

A sample ad says so in two places:

- The footer of the message reads **DiscorAds sandbox**. DiscorAds adds it to the message, so it cannot be left out.
- `result.data.sandbox` is `true`.

```ts
const result = await discorads.guild(guildId).requestAd();
if (result.success && result.data.sandbox) {
  console.log('Sample ad: no click is paid.');
}
```

A sample ad has no `endsAt`, and the answers of a test key list no ended ads.

## Check the mode of a key

```ts
const me = await discorads.me();
if (me.success) console.log(me.data.name, me.data.mode);
```

> Keep the live key out of your development bot. A click on a real ad is billed to an advertiser.
{: .warning}
