import { endpoint } from '../core/http.client.js';
import type { NoAdReason, Result } from '../core/result.js';
import { type Infer, type Schema, schema } from '../core/schema.js';

/** Languages an audience can be declared in. */
export type GuildLanguage = 'en' | 'fr' | 'es' | 'de' | 'it';

/** What an administrator declares when turning ads on for a server. */
export interface GuildSettings {
  language: GuildLanguage;
  tagIds: string[];
}

/** The ad settings of a server as DiscorAds stores them. */
export interface Guild extends GuildSettings {
  guildId: string;
  enabled: boolean;
}

/** What the bot knows about a server, sent with each ad request so DiscorAds can recognise it. */
export interface GuildContext {
  locale?: string | undefined;
  name?: string | undefined;
  description?: string | null | undefined;
  memberCount?: number | undefined;
}

/** A Discord message payload, ready to pass to a send or follow-up call. */
export interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

/** Where the ad ended up once posted. */
export interface AdDelivery {
  messageId: string;
  channelId: string;
}

/** An ad to post, with the call that reports it was posted. */
export interface Ad {
  id: string;
  message: AdMessage;
  sandbox: boolean;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

/** Options of a single ad request: the server context, and whether the channel is age-restricted. */
export interface RequestAdOptions extends GuildContext {
  nsfw?: boolean;
}

/** The longest text the API takes for each field of the server context. */
export const GUILD_CONTEXT_MAX_LENGTHS = { locale: 16, name: 100, description: 1000 } as const;

const GUILD_PATH = '/sdk/v1/guilds/:guildId';

const languageSchema = schema.oneOf<GuildLanguage>(['en', 'fr', 'es', 'de', 'it']);

const guildSettingsSchema: Schema<GuildSettings> = schema.object({
  language: languageSchema,
  tagIds: schema.array(schema.string()),
});

const guildSchema: Schema<Guild> = schema.object({
  guildId: schema.string(),
  enabled: schema.boolean(),
  language: languageSchema,
  tagIds: schema.array(schema.string()),
});

const guildContextSchema: Schema<GuildContext> = schema.object({
  locale: schema.optional(schema.string()),
  name: schema.optional(schema.string()),
  description: schema.optional(schema.nullable(schema.string())),
  memberCount: schema.optional(schema.number()),
});

const adMessageSchema: Schema<AdMessage> = schema.object({
  embeds: schema.array(schema.record()),
  components: schema.array(schema.record()),
});

const adDeliverySchema: Schema<AdDelivery> = schema.object({
  messageId: schema.string(),
  channelId: schema.string(),
});

const adAnswerSchema = schema.object({
  ad: schema.nullable(
    schema.object({ id: schema.string(), message: adMessageSchema, sandbox: schema.boolean() }),
  ),
  reason: schema.optional(
    schema.oneOf<NoAdReason>([
      'COOLDOWN_ACTIVE',
      'NO_FILL',
      'GUILD_NOT_ENABLED',
      'CHANNEL_NOT_ELIGIBLE',
    ]),
  ),
  retryAfterSeconds: schema.optional(schema.number()),
});

/** The answer to an ad request: an ad, or the reason there is none, and how long to wait. */
export type AdAnswer = Infer<typeof adAnswerSchema>;

/** The endpoints of one server: its ad settings, and its ads. */
export const guildEndpoints = {
  enable: endpoint({
    method: 'PUT',
    path: GUILD_PATH,
    input: guildSettingsSchema,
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
  requestAd: endpoint({
    method: 'POST',
    path: `${GUILD_PATH}/ads`,
    input: guildContextSchema,
    output: adAnswerSchema,
    retry: false,
  }),
  confirmAd: endpoint({
    method: 'POST',
    path: '/sdk/v1/ads/:adId/delivered',
    input: adDeliverySchema,
    output: schema.nothing(),
    retry: true,
  }),
};
