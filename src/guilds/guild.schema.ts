import { endpoint } from '../core/http.client.js';
import { type Schema, schema } from '../core/schema.js';

/** Whether sponsored messages are on for a server, and since when they are off. */
export interface Guild {
  guildId: string;
  enabled: boolean;
  disabledAt: string | null;
}

const GUILD_PATH = '/sdk/v1/guilds/:guildId';

const guildSchema: Schema<Guild> = schema.object({
  guildId: schema.string(),
  enabled: schema.boolean(),
  disabledAt: schema.nullable(schema.string()),
});

/** The endpoints of the off switch of a server: turn it on, read it, turn it off. */
export const guildEndpoints = {
  enable: endpoint({
    method: 'PUT',
    path: GUILD_PATH,
    input: schema.nothing(),
    output: guildSchema,
    retry: true,
  }),
  read: endpoint({
    method: 'GET',
    path: GUILD_PATH,
    input: schema.nothing(),
    output: guildSchema,
    retry: true,
  }),
  disable: endpoint({
    method: 'DELETE',
    path: GUILD_PATH,
    input: schema.nothing(),
    output: schema.nothing(),
    retry: true,
  }),
};
