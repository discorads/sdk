# Architecture

The SDK is small on purpose. A folder holds one domain, and a file is named `<thing>.<role>.ts`
after what it holds. Its test sits next to it.

| Role                                           | What the file holds                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `*.schema.ts`                                  | The API contract of a domain: its types, their schemas, its endpoints. |
| `*.client.ts`                                  | A class a caller holds: the public clients, the HTTP client of an API. |
| `*.command.ts`                                 | The class that runs the `/discorads` command for one server.           |
| `*.handler.ts`, `*.sender.ts`, `*.renderer.ts` | A function of the adapter: it routes, posts or renders.                |
| `*.initializer.ts`, `*.registrar.ts`           | A function of the adapter: it binds the SDK to a client, registers.    |
| `*.test.ts`                                    | The tests of the file it is named after, through the public entries.   |

```
src/
  index.ts                      public entry: everything a bot imports from @discorads/sdk
  core/                         shared building blocks; know nothing about DiscorAds resources
    result.ts                   Result, SdkError, error codes, ok / fail / failFrom
    schema.ts                   Schema and the `schema` builders
    http.client.ts              HttpClient (abstract), Endpoint and `endpoint()`
  client/                       what a bot creates first
    discorads.client.ts         DiscorAdsClient: me(), guild(id)
    discorads.schema.ts         Application, and the `me` endpoint
    backend.client.ts           BackendClient: the DiscorAds backend, identified by the API key
  guilds/                       one Discord server
    guild.client.ts             GuildClient: enable, get, disable, requestAd, takeEndedAds, the wait
    guild.schema.ts             Guild, GuildContext, Ad, EndedAd and their endpoints
  discordjs/                    adapter for discord.js, published as @discorads/sdk/discordjs
    index.ts                    public entry of the adapter
    client.initializer.ts       initialize: registers the command once the client is ready, answers it
    ad.sender.ts                sendAd: posts an ad and confirms it, deletes the ads that ended
    card.renderer.ts            Card, and how it is rendered (Components V2)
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

| Class             | What it holds                                   | Why it is an object                                   |
| ----------------- | ----------------------------------------------- | ----------------------------------------------------- |
| `HttpClient`      | base URL, timeout, `fetch`                      | Sends, retries and checks every call of one API.      |
| `BackendClient`   | the API key                                     | Extends `HttpClient`: says how the backend is called. |
| `DiscorAdsClient` | a `BackendClient`, one `GuildClient` per server | The entry a bot holds.                                |
| `GuildClient`     | the `HttpClient`, the server, wait, ended ads   | The operations of one server; remembers its wait.     |
| `ServerCommand`   | a `GuildClient`, the member's texts             | Runs a subcommand and builds its card.                |

`DiscorAdsClient` composes the others: it builds the `BackendClient` once and hands it to every
`GuildClient` it creates. The same server always gets the same `GuildClient`, so the wait the API
sets after an ad holds for every caller. Schemas are plain objects built by `schema.*`, endpoints
are plain objects declared with `endpoint()`, and `initialize`, `sendAd`, `handleInteraction` and
the card renderer are functions: none of them keeps state.

## How a call travels

`client.guild(id).requestAd(context)` goes through three objects:

1. `DiscorAdsClient` hands out the `GuildClient` of the server.
2. `GuildClient` checks its wait, picks the endpoint, `guildEndpoints.requestAd`, builds the body
   from the server context, and keeps the wait the API sets.
3. `HttpClient`, through `BackendClient` which adds the API key, checks the body against the input
   schema, sends it with a timeout, retries once when the endpoint allows it, checks the answer
   against the output schema, and returns a `Result`.

## Schemas and endpoints

Every endpoint is declared once, in the `*.schema.ts` of its domain:

```ts
export const guildEndpoints = {
  requestAd: endpoint({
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
| `guilds/`    | `core/`, `guilds/`                                          |
| `client/`    | `core/`, `guilds/`, `client/`                               |
| `discordjs/` | `discordjs/`, the public entry `index.ts`, `core/result.ts` |

Every folder under `src/` is a line of this table. The adapter uses the SDK the way a bot does,
through the public client.

## Where a new file goes

- A new call on a server: its endpoint and types in `guild.schema.ts`, its method in
  `GuildClient`, its types exported from `index.ts`.
- A new call on the application: its endpoint in `discorads.schema.ts`, its method in
  `DiscorAdsClient`.
- A new domain (more than a call or two, with its own state): a folder with its `*.schema.ts` and
  its `*.client.ts`, a line in the import table, and its client handed out by `DiscorAdsClient`.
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
