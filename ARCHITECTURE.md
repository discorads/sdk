# Architecture

The SDK is small on purpose, and every file has one job that its name states. A file is named
`<thing>.<role>.ts`, and its test sits next to it.

| Role             | What the file holds                                                             |
| ---------------- | ------------------------------------------------------------------------------- |
| `*.interface.ts` | The types a bot sees. No code.                                                  |
| `*.schema.ts`    | The schemas of what the API takes and answers, and the endpoints that use them. |
| `*.service.ts`   | A class that calls the endpoints of its module and returns results.             |
| `*.client.ts`    | A class a caller holds: the public clients, and the HTTP client of one API.     |
| `*.cache.ts`     | A class that remembers something in memory.                                     |
| `*.test.ts`      | The tests of the folder it sits in.                                             |

```
src/
  index.ts                      public entry: everything a bot imports from @discorads/sdk
  client/                       what a bot holds
    discorads.client.ts         DiscorAdsClient: builds the API client and the services
    guild.client.ts             GuildClient: the operations of one server
  api/                          one HTTP client per API the SDK talks to
    backend.client.ts           BackendClient: the DiscorAds backend, identified by the API key
  modules/                      one folder per resource of the API
    applications/               application.interface · .schema · .service · .test
    tags/                       tag.interface · .schema · .service · .test
    guilds/                     guild.interface · .schema · .service · .test
    ads/                        ad.interface · .schema · .service · .test, ad-cooldown.cache
  core/                         shared building blocks; know nothing about DiscorAds resources
    http/                       HttpClient (abstract), Endpoint
    schema/                     Schema and the `schema` builders
    result/                     Result, SdkError, error codes, ok / fail
  discordjs/                    adapter for discord.js, published as @discorads/sdk/discordjs
    index.ts                    public entry of the adapter
    ads/                        ad.sender: posts an ad after an interaction and confirms it
    command/                    the /discorads command
      command.definition.ts     the command as Discord registers it, and its menu identifiers
      command.handler.ts        CommandHandler: routes an interaction, answers with a card
      command.service.ts        CommandService: what each subcommand does
      command.cards.ts          CommandCards: the cards of the command
      locales/                  the texts, one file per language
    cards/                      Card and CardRenderer (Components V2)
    shared/                     what the ad sender and the command both use
tests/
  architecture.test.ts          fails when an import breaks the table below
  support/                      fake API server, fake interactions, fixtures
```

## How a call travels

`client.guild(id).enable(settings)` goes through four classes, each with one job:

1. `GuildClient` (client) knows the server and delegates.
2. `GuildService` (module) picks the endpoint: `guildEndpoints.enable`.
3. `BackendClient` (api) adds the API key.
4. `HttpClient` (core) checks the body against the input schema, sends it with a timeout, retries
   once when the endpoint allows it, checks the answer against the output schema, and returns a
   `Result`.

## Schemas and endpoints

Every endpoint is declared once, in the schema file of its module:

```ts
export const guildEndpoints = {
  enable: new Endpoint({
    method: 'PUT',
    path: '/sdk/v1/guilds/:guildId',
    input: guildSettingsSchema,
    output: guildSchema,
    retry: true,
  }),
};
```

- The path parameters, the body and the answer of a call are typed from this declaration.
- A body that does not match `input` fails with `INVALID_REQUEST` before any request is sent.
- An answer that does not match `output` fails with `INVALID_RESPONSE`.
- Schemas come from `core/schema`, written in the SDK so the package keeps zero dependency.
- An interface is written by hand in `*.interface.ts`, and its schema is typed against it
  (`Schema<Guild>`), so the two cannot drift apart.

## Who may import whom

| Layer             | May import                                                |
| ----------------- | --------------------------------------------------------- |
| `core/`           | `core/`                                                   |
| `api/`            | `core/`, `api/`                                           |
| `modules/<name>/` | `core/`, its own folder                                   |
| `client/`         | `core/`, `api/`, `modules/`, `client/`                    |
| `discordjs/`      | `discordjs/`, the public entry `index.ts`, `core/result/` |

A module never imports another module: what ties two modules together lives in `client/`. The
adapter uses the SDK the way a bot does, through the public client.

## Classes

State and dependencies live in classes that receive what they need in their constructor:
services receive the `HttpClient`, the command service receives the client and its cards. The
public functions `sendAd` and `handleInteraction` are one-line doors to `AdSender` and
`CommandHandler`. Pure data (interfaces, schemas, texts, the command definition) stays data.

## Where a new file goes

- A new API call: its endpoint in the `*.schema.ts` of its module, its method in the
  `*.service.ts`, its types in the `*.interface.ts`, exported from `index.ts`.
- A new resource: a new folder under `modules/` with the four files, wired in
  `DiscorAdsClient`.
- A second API (an authentication service, for instance): a new `*.client.ts` under `api/` that
  extends `HttpClient` and says how it identifies itself.
- A new subcommand: its definition in `command.definition.ts`, its method in
  `command.service.ts`, its card in `command.cards.ts`, its branch in `command.handler.ts`, its
  texts in every locale.
- An adapter for another Discord library: a sibling of `discordjs/`, with its own entry in
  `tsup.config.ts` and in the `exports` of `package.json`, and its line in the table above.

## Conventions

- A public call never throws: it returns a `Result`.
- The package has no runtime dependency. discord.js is imported for its types only.
- Tests go through the public entries, against a real local HTTP server.
