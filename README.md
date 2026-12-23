# @discorads/sdk

Show DiscorAds sponsored messages from your Discord bot, and get paid per click.

> Private beta: install it with `npm install @discorads/sdk@beta`.

## Usage

```ts
import { DiscorAdsClient } from '@discorads/sdk';

const discorads = new DiscorAdsClient({ apiKey: process.env.DISCORADS_API_KEY });

const result = await discorads.ads.request(guild.id, {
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

When an ad ends, its message should leave the channel. Each ad request also tells which ads of
your bot ended on the server; delete their messages, then report them:

```ts
const GONE = [10003, 10008]; // Unknown Channel, Unknown Message: already deleted

for (const ended of discorads.ads.takeEnded(guild.id)) {
  const deleted = await guild.channels
    .fetch(ended.channelId)
    .then((found) => (found?.isTextBased() ? found.messages.delete(ended.messageId) : undefined))
    .then(
      () => true,
      (error) => GONE.includes(error.code),
    );
  if (deleted) await ended.confirmRemoved();
}
```

That only happens when a member uses your bot again on that server. To delete them within a
minute of their end, call `discorads.ads.listEnded()` every minute from each process of your bot.

With discord.js, one call does all of this in the background, shard by shard, and registers the
`/discorads` command that lets an administrator turn ads off, and answers it:

```ts
import { initialize, sendAd } from '@discorads/sdk/discordjs';

initialize(discorads, client);
```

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

## Releasing

1. Set `version` in `package.json` and name the version in both changelogs, in a pull request.
2. Once it is merged, tag that commit of `main` and push the tag:

```bash
git tag v0.1.0-beta.1 && git push origin v0.1.0-beta.1
```

The `release` workflow checks the tag against `package.json`, runs every check and publishes.
A version with a suffix, such as `0.1.0-beta.1`, goes to the `beta` channel, installed with
`npm install @discorads/sdk@beta`. A plain version, such as `0.1.0`, goes to `latest`.

Until a plain version exists, the workflow also points `latest` at each new beta, so that
`npm install @discorads/sdk` does not install an old one. Once `latest` holds a plain version, betas
leave it alone. This needs **Allow npm dist-tag** in the trusted publisher settings of the package on
npmjs.com. If the job fails, the version is still published: run the failed job again.

## License

MIT
