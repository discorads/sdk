import { EventEmitter } from 'node:events';
import {
  type APIApplicationCommand,
  ApplicationCommand,
  type Client,
  Collection,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js';
import { type DiscordError, discordError } from './discord-interactions.js';

/** What the fake client recorded of the calls made to Discord. */
export interface RecordedCommands {
  fetched: unknown[];
  created: unknown[];
}

/** A message deletion the fake client received, and when. */
export interface RecordedDeletion {
  route: string;
  at: number;
}

/** How the fake client differs from a bot that just logged in with no command registered. */
export interface ClientShape {
  ready?: boolean;
  registered?: RESTPostAPIChatInputApplicationCommandsJSONBody[];
  refuse?: boolean;
  shard?: { ids: number[]; count: number };
  deleteErrors?: Record<string, DiscordError>;
}

function withoutLocalizations({
  description_localizations: _,
  ...command
}: APIApplicationCommand): APIApplicationCommand {
  return {
    ...command,
    options: command.options?.map(({ description_localizations: __, ...option }) => option),
  } as APIApplicationCommand;
}

/** The command as Discord answers it once registered, with the fields Discord adds. */
export function storedCommand(
  body: RESTPostAPIChatInputApplicationCommandsJSONBody,
  id = 'command_1',
): APIApplicationCommand {
  const stored = {
    id,
    application_id: 'application_1',
    version: '1',
    type: 1,
    nsfw: false,
    name_localizations: null,
    integration_types: [0],
    ...body,
  };
  if (body.options) {
    stored.options = body.options.map((option) => ({ name_localizations: null, ...option }));
  }
  return stored as APIApplicationCommand;
}

/** A fake discord.js client whose application commands live in memory. */
export function discordClient(shape: ClientShape = {}) {
  const recorded: RecordedCommands = { fetched: [], created: [] };
  const deletions: RecordedDeletion[] = [];
  const emitter = new EventEmitter();
  let ready = shape.ready ?? false;
  const stored = (shape.registered ?? []).map((body, index) =>
    storedCommand(body, `command_${index}`),
  );
  const client = Object.assign(emitter, {
    isReady: () => ready,
    application: null as unknown,
    shard: shape.shard ?? null,
    rest: {
      delete: async (route: string) => {
        deletions.push({ route, at: Date.now() });
        const refusal = shape.deleteErrors?.[route];
        if (refusal) {
          throw discordError(refusal);
        }
      },
    },
  });
  const application = {
    id: 'application_1',
    commands: {
      fetch: async (options: { withLocalizations?: boolean } = {}) => {
        recorded.fetched.push(options);
        if (shape.refuse) {
          throw new Error('Missing Access');
        }
        const answered = stored.map((command) =>
          options.withLocalizations ? command : withoutLocalizations(command),
        );
        return new Collection(
          answered.map((data) => [
            data.id,
            Reflect.construct(ApplicationCommand, [client, data]) as ApplicationCommand,
          ]),
        );
      },
      create: async (body: RESTPostAPIChatInputApplicationCommandsJSONBody) => {
        if (shape.refuse) {
          throw new Error('Missing Access');
        }
        recorded.created.push(body);
      },
    },
  };
  client.application = application;
  const login = () => {
    ready = true;
    emitter.emit('clientReady', client);
  };
  const destroy = () => {
    ready = false;
  };
  return { client: client as unknown as Client, recorded, deletions, login, destroy };
}
