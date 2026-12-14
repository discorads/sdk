# @discorads/sdk

Show DiscorAds sponsored messages from your Discord bot, and get paid per click.

> Work in progress. Nothing is published on npm yet.

## Usage

```ts
import { DiscorAdsClient } from '@discorads/sdk';

const discorads = new DiscorAdsClient({ apiKey: process.env.DISCORADS_API_KEY });

const result = await discorads.guild(guild.id).requestAd({
  locale: guild.preferredLocale,
  name: guild.name,
  description: guild.description,
  memberCount: guild.memberCount,
});
if (!result.success) {
  return;
}

const sent = await channel.send(result.data.message);
await result.data.confirm({ messageId: sent.id, channelId: sent.channelId });
```

The server context is optional; DiscorAds uses it to recognise the server, so no server
administrator has anything to set up. An administrator can only turn sponsored messages off for
their server, and back on.

No call ever throws. When there is no ad to show, `result.error.code` says why
(`COOLDOWN_ACTIVE`, `NO_FILL`, `GUILD_NOT_ENABLED`, ...) and `retryAfterSeconds`
says when to ask again.

## Development

```bash
bun install
bun run typecheck
bun run check
bun run test
bun run build
```

Requires Node 22 or later.

## License

MIT
