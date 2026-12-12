# Architecture

The SDK is small on purpose. Its source is split in layers, and each layer may only import the
ones listed for it. `tests/architecture.test.ts` fails when an import breaks that rule.

```
src/
  index.ts            public entry: everything a bot can import from @discorads/sdk
  client.ts           DiscorAdsClient: builds the transport and hands out the resources
  core/               transport and shared primitives; knows nothing about the DiscorAds API
    http.ts           authenticated fetch, timeout, single retry, status → error code
    result.ts         Result, SdkError, error codes, ok / fail
  resources/          one file per API resource: its types and its calls
    routes.ts         every API path, in one place
    applications.ts   the application behind the key
    tags.ts           the topics a server can pick
    guilds.ts         GuildClient: the ad settings of one server
    ads.ts            ad request, delivery confirmation, response validation
    cooldown.ts       the wait the API asked for, remembered per server
  discordjs/          adapter for discord.js, published as @discorads/sdk/discordjs
    index.ts          public entry of the adapter
    send-ad.ts        posts an ad after an interaction and confirms it
    delivery.ts       turns a Discord refusal into a result
    command/
      definition.ts   the /discorads command as Discord registers it, and its menu identifiers
      handler.ts      routes an interaction to an action and sends the card back
      actions.ts      what each subcommand does, through the public client
    views/
      card.ts         renders a card as Components V2
      command-cards.ts  the cards of the command: text, failure, topic picker
    locales/
      index.ts        the shape of the texts and the language choice
      en.ts, fr.ts    the texts, one file per language
```

## Who may import whom

| Layer                   | May import                                                  |
| ----------------------- | ----------------------------------------------------------- |
| `core/`                 | `core/`                                                     |
| `resources/`            | `core/`, `resources/`                                       |
| `client.ts`, `index.ts` | `core/`, `resources/`                                       |
| `discordjs/`            | `discordjs/`, the public entry `index.ts`, `core/result.ts` |

The adapter uses the SDK the way a bot does: through the public client. It never reaches the
transport or a resource directly, so it cannot depend on something a bot could not use.

## Inside the adapter

The command follows the split of a web framework: the handler is the controller, an action is the
service, a view renders, a locale holds the texts.

- `handler.ts` reads the interaction and picks the action. It holds no rule.
- `actions.ts` talks to DiscorAds and returns a `Card`. It never touches the interaction.
- `views/` turn a `Card` into what Discord displays. They call nothing.
- `locales/` hold every sentence a member reads.

## Where a new file goes

- A new API call: in the file of its resource under `resources/`, with its path in `routes.ts`
  and its types next to it. Export the types from `index.ts`.
- A new subcommand: its definition in `definition.ts`, its action in `actions.ts`, its branch in
  `handler.ts`, its texts in every locale.
- A new language of the command: one file under `locales/`, added to `COMMAND_MESSAGES`.
- An adapter for another Discord library: a sibling of `discordjs/`, with its own entry in
  `tsup.config.ts` and in the `exports` of `package.json`, and its line in the table above.

## Conventions

- A public call never throws: it returns a `Result`.
- The package has no runtime dependency. discord.js is imported for its types only.
- Tests go through the public entries, against a real local HTTP server.
