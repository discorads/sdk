import { Endpoint } from '../../core/http/endpoint.js';
import { type Schema, schema } from '../../core/schema/schema.js';
import type { Guild, GuildLanguage, GuildSettings } from './guild.interface.js';

const GUILD_PATH = '/sdk/v1/guilds/:guildId';
const GUILD_LANGUAGES: readonly GuildLanguage[] = ['en', 'fr', 'es', 'de', 'it'];

/** The settings an administrator sends when turning ads on. */
export const guildSettingsSchema: Schema<GuildSettings> = schema.object({
  language: schema.oneOf(GUILD_LANGUAGES),
  tagIds: schema.array(schema.string()),
});

/** The ad settings of a server as the API returns them. */
export const guildSchema: Schema<Guild> = schema.object({
  guildId: schema.string(),
  enabled: schema.boolean(),
  language: schema.oneOf(GUILD_LANGUAGES),
  tagIds: schema.array(schema.string()),
});

/** The endpoints about the ad settings of a server. */
export const guildEndpoints = {
  enable: new Endpoint({
    method: 'PUT',
    path: GUILD_PATH,
    input: guildSettingsSchema,
    output: guildSchema,
    retry: true,
  }),
  read: new Endpoint({
    method: 'GET',
    path: GUILD_PATH,
    input: schema.nothing(),
    output: guildSchema,
    retry: true,
  }),
  disable: new Endpoint({
    method: 'DELETE',
    path: GUILD_PATH,
    input: schema.nothing(),
    output: schema.nothing(),
    retry: true,
  }),
};
