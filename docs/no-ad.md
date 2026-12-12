---
ref: no-ad
permalink: /no-ad/
title: When there is no ad
description: Getting no ad is normal. Every case comes back as a result with a code.
---

## Try each case

{% include result-explorer.html %}

## Nothing to show

| Code | Meaning | What to do |
| --- | --- | --- |
| `COOLDOWN_ACTIVE` | An ad was shown on this server less than 30 minutes ago | Nothing |
| `NO_FILL` | No advertiser matches this server right now | Nothing |
| `GUILD_NOT_ENABLED` | No administrator turned ads on | Suggest your setup command |
| `CHANNEL_NOT_ELIGIBLE` | The channel is age-restricted | Nothing |

When `retryAfterSeconds` is present, it says how long to wait before the next ad can show.

## Something went wrong

| Code | Meaning |
| --- | --- |
| `INVALID_API_KEY` | The key is missing or wrong |
| `APPLICATION_DISABLED` | Your application was turned off |
| `RATE_LIMITED` | Too many calls; wait `retryAfterSeconds` |
| `INVALID_REQUEST` | The API refused what was sent |
| `NOT_FOUND` | The server or ad does not exist |
| `TIMEOUT` | No answer within two seconds |
| `NETWORK_ERROR` | The API could not be reached |
| `SERVER_ERROR` | The API failed |
| `INVALID_RESPONSE` | The answer could not be read |

## One pattern covers everything

```ts
const result = await discorads.guild(guildId).requestAd();
if (!result.success) {
  if (result.error.code === 'GUILD_NOT_ENABLED') suggestSetup(interaction);
  return;
}
```

> Log `result.error.code` while you build. In production, the only code worth acting on is `GUILD_NOT_ENABLED`.
{: .tip}
