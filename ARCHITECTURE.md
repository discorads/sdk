# Architecture

The SDK is small on purpose. A folder holds one domain, and a file is named `<thing>.<role>.ts`
after what it holds. Its test sits next to it.

| Role                                                           | What the file holds                                                        |
| -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `*.schema.ts`                                                  | The API contract of a domain: its types, their schemas, its endpoints.     |
| `*.client.ts`                                                  | A class a caller creates: the public client, the HTTP client of an API.    |
| `*.resource.ts`                                                | The calls on one resource of the API, reached from the client.             |
| `*.store.ts`                                                   | State kept between calls and shared by resources.                          |
| `*.command.ts`                                                 | The class that runs the `/discorads` command for one server.               |
| `*.handler.ts`, `*.sender.ts`, `*.renderer.ts`, `*.remover.ts` | A function of the adapter: it routes, posts, renders or deletes.           |
| `*.initializer.ts`, `*.registrar.ts`, `*.poller.ts`            | A function of the adapter: it binds the SDK to a client, registers, polls. |
| `*.flags.ts`                                                   | Discord bit flags, since discord.js is imported for its types only.        |
| `*.test.ts`                                                    | The tests of the file it is named after, through the public entries.       |

```
src/
  index.ts                      public entry: everything a bot imports from @discorads/sdk
  core/                         shared building blocks; know nothing about DiscorAds resources
    result.ts                   Result, SdkError, error codes, ok / fail / failFrom
    schema.ts                   Schema and the `schema` builders
    http.client.ts              HttpClient (abstract), Endpoint and `endpoint()`
  client/                       what a bot creates first
    discorads.client.ts         DiscorAdsClient: ads, guilds, me()
    discorads.schema.ts         Application, and the `me` endpoint
    backend.client.ts           BackendClient: the DiscorAds backend, identified by the API key
  ads/                          the ads of the application
    ads.resource.ts             Ads: request(guildId), takeEnded(guildId), listEnded(shards)
    ad.schema.ts                GuildContext, Ad, AdMessage, EndedAd, Shards and their endpoints
    wait.store.ts               WaitStore: the wait the API set for each server
  guilds/                       the off switch of each server
    guilds.resource.ts          Guilds: get, enable, disable
    guild.schema.ts             Guild and its endpoints
  discordjs/                    adapter for discord.js, published as @discorads/sdk/discordjs
    index.ts                    public entry of the adapter
    client.initializer.ts       initialize: once the client is ready, registers the command, deletes ended ads
    ended-ads.poller.ts         pollEndedAds: lists the ended ads of the shards of the client, each minute
    ad.remover.ts               removeEndedAds: deletes their messages one at a time, reports each
    ad.sender.ts                sendAd: posts an ad and confirms it, deletes the ads that ended
    card.renderer.ts            Card, and how it is rendered (Components V2)
    message.flags.ts            the Discord message flags the adapter sets
    command/                    the /discorads command
      command.definition.ts     the command as Discord registers it, and its menu identifiers
      command.handler.ts        handleInteraction: routes an interaction, answers with a card
      command.registrar.ts      registerCommand: writes the command only when Discord holds another
      server.command.ts         ServerCommand: what each subcommand does on one server
      locales/                  the texts, one file per language
tests/
  architecture.test.ts          fails when an import breaks the table below
  support/                      fake API server, fake interactions, fixtures
```

## Objects

| Class             | What it holds                              | Why it is an object                                   |
| ----------------- | ------------------------------------------ | ----------------------------------------------------- |
| `HttpClient`      | base URL, timeout, `fetch`                 | Sends, retries and checks every call of one API.      |
| `BackendClient`   | the API key                                | Extends `HttpClient`: says how the backend is called. |
| `DiscorAdsClient` | a `BackendClient`, `ads`, `guilds`         | The entry a bot holds.                                |
| `Ads`             | the `HttpClient`, the waits, the ended ads | Remembers, per server, the wait and the ended ads.    |
| `Guilds`          | the `HttpClient`, the waits                | Turning a server back on clears its wait.             |
| `WaitStore`       | the wait of each server                    | Shared by `Ads` and `Guilds`.                         |
| `ServerCommand`   | `Guilds`, the server, the member's texts   | Runs a subcommand and builds its card.                |

`DiscorAdsClient` composes the others: it builds the `BackendClient` and the `WaitStore` once and
hands them to `Ads` and `Guilds`. Every call takes the server it is about, and the state of each
server is kept by server identifier, so the wait the API sets after an ad holds for every caller.
Schemas are plain objects built by `schema.*`, endpoints
are plain objects declared with `endpoint()`, and `initialize`, `sendAd`, `handleInteraction` and
the card renderer are functions: none of them keeps state. `pollEndedAds` keeps only the timer of
its next poll, and stops once the client is no longer ready.

## How a call travels

`client.ads.request(guildId, context)` goes through two objects:

1. `Ads` checks the wait of the server in the `WaitStore`, picks the endpoint,
   `adEndpoints.request`, builds the body from the server context, and keeps the wait the API sets
   and the ads that ended.
2. `HttpClient`, through `BackendClient` which adds the API key, checks the body against the input
   schema, sends it with a timeout, retries once when the endpoint allows it, checks the answer
   against the output schema, and returns a `Result`.

## Schemas and endpoints

Every endpoint is declared once, in the `*.schema.ts` of its domain:

```ts
export const adEndpoints = {
  request: endpoint({
    method: 'POST',
    path: '/sdk/v1/guilds/:guildId/ads',
    input: guildContextSchema,
    output: adAnswerSchema,
    retry: false,
  }),
};
```

- The path parameters, the body and the answer of a call are typed from this declaration.
- A body that does not match `input` fails with `INVALID_REQUEST` before any request is sent.
- An answer that does not match `output` fails with `INVALID_RESPONSE`.
- Schemas come from `core/schema.ts`, written in the SDK so the package keeps zero dependency.
- A public type is written by hand next to its schema, and the schema is typed against it
  (`Schema<Guild>`), so the two cannot drift apart.

## Who may import whom

| Layer        | May import                                                  |
| ------------ | ----------------------------------------------------------- |
| `core/`      | `core/`                                                     |
| `ads/`       | `core/`, `ads/`                                             |
| `guilds/`    | `core/`, `ads/wait.store.ts`, `guilds/`                     |
| `client/`    | `core/`, `ads/`, `guilds/`, `client/`                       |
| `discordjs/` | `discordjs/`, the public entry `index.ts`, `core/result.ts` |

Every folder under `src/` is a line of this table. The adapter uses the SDK the way a bot does,
through the public client.

## Where a new file goes

- A new call on the ads: its endpoint and types in `ad.schema.ts`, its method in `Ads`, its types
  exported from `index.ts`. A call on the off switch of a server goes the same way in `guilds/`.
- A new call on the application: its endpoint in `discorads.schema.ts`, its method in
  `DiscorAdsClient`.
- A new resource of the API: a folder with its `*.schema.ts` and its `*.resource.ts`, a line in
  the import table, and a property of `DiscorAdsClient`. Every call takes the identifiers it is
  about; a resource keeps no identifier of its own.
- A second API (an authentication service, for instance): a new `*.client.ts` that extends
  `HttpClient` and says how it identifies itself.
- A new subcommand: its definition in `command.definition.ts`, its method and card in
  `server.command.ts`, its branch in `ServerCommand.run`, its texts in every locale.
- An adapter for another Discord library: a sibling of `discordjs/`, with its own entry in
  `tsup.config.ts` and in the `exports` of `package.json`, and its line in the table above.

## Conventions

- A public call never throws: it returns a `Result`.
- The package has no runtime dependency. discord.js is imported for its types only.
- A class exists only when it holds state or dependencies used by more than one method.
- Tests go through the public entries, against a real local HTTP server.
