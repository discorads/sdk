import { endpoint } from '../core/http.client.js';
import type { NoAdReason, Result } from '../core/result.js';
import { type Infer, type Schema, schema } from '../core/schema.js';

/** Whether sponsored messages are on for a server, and since when they are off. */
export interface Guild {
  guildId: string;
  enabled: boolean;
  disabledAt: string | null;
}

/** What the bot knows about a server, sent with each ad request so DiscorAds can recognise it. */
export interface GuildContext {
  locale?: string | undefined;
  name?: string | undefined;
  description?: string | null | undefined;
  memberCount?: number | undefined;
}

/** An embed of a sponsored message, in the shape the Discord API takes. */
export interface AdEmbed {
  title?: string;
  description?: string;
  url?: string;
  timestamp?: string;
  color?: number;
  author?: { name: string; url?: string; icon_url?: string };
  fields?: { name: string; value: string; inline?: boolean }[];
  image?: { url: string };
  thumbnail?: { url: string };
  footer?: { text: string; icon_url?: string };
}

/** A button that opens the tracked link of a sponsored message. */
export interface AdLinkButton {
  type: 2;
  style: 5;
  label?: string;
  url: string;
}

/** A row of link buttons under a sponsored message. */
export interface AdActionRow {
  type: 1;
  components: AdLinkButton[];
}

/** A Discord message payload, ready to pass to a send or follow-up call. */
export interface AdMessage {
  embeds: AdEmbed[];
  components: AdActionRow[];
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
  endsAt?: string | undefined;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

/** A posted ad that ended: its message to delete, with the call that reports it deleted. */
export interface EndedAd extends AdDelivery {
  id: string;
  confirmRemoved(): Promise<Result<void>>;
}

/** Options of a single ad request: the server context, and whether the channel is age-restricted. */
export interface RequestAdOptions extends GuildContext {
  nsfw?: boolean;
}

/** The longest text the API takes for each field of the server context. */
export const GUILD_CONTEXT_MAX_LENGTHS = { locale: 16, name: 100, description: 1000 } as const;

const GUILD_PATH = '/sdk/v1/guilds/:guildId';

const guildSchema: Schema<Guild> = schema.object({
  guildId: schema.string(),
  enabled: schema.boolean(),
  disabledAt: schema.nullable(schema.string()),
});

const guildContextSchema: Schema<GuildContext> = schema.object({
  locale: schema.optional(schema.string()),
  name: schema.optional(schema.string()),
  description: schema.optional(schema.nullable(schema.string())),
  memberCount: schema.optional(schema.number()),
});

const optionalString = () => schema.optional(schema.string());

const embedImageSchema = schema.object<NonNullable<AdEmbed['image']>>({
  url: schema.string(),
});

const embedAuthorSchema = schema.object<NonNullable<AdEmbed['author']>>({
  name: schema.string(),
  url: optionalString(),
  icon_url: optionalString(),
});

const embedFieldSchema = schema.object<NonNullable<AdEmbed['fields']>[number]>({
  name: schema.string(),
  value: schema.string(),
  inline: schema.optional(schema.boolean()),
});

const embedFooterSchema = schema.object<NonNullable<AdEmbed['footer']>>({
  text: schema.string(),
  icon_url: optionalString(),
});

const embedSchema = schema.object<AdEmbed>({
  title: optionalString(),
  description: optionalString(),
  url: optionalString(),
  timestamp: optionalString(),
  color: schema.optional(schema.number()),
  author: schema.optional(embedAuthorSchema),
  fields: schema.optional(schema.array(embedFieldSchema)),
  image: schema.optional(embedImageSchema),
  thumbnail: schema.optional(embedImageSchema),
  footer: schema.optional(embedFooterSchema),
});

const linkButtonSchema = schema.object<AdLinkButton>({
  type: schema.literal(2),
  style: schema.literal(5),
  label: optionalString(),
  url: schema.string(),
});

const actionRowSchema = schema.object<AdActionRow>({
  type: schema.literal(1),
  components: schema.array(linkButtonSchema),
});

const adMessageSchema: Schema<AdMessage> = schema.object({
  embeds: schema.array(embedSchema),
  components: schema.array(actionRowSchema),
});

const adDeliverySchema: Schema<AdDelivery> = schema.object({
  messageId: schema.string(),
  channelId: schema.string(),
});

const endedAdSchema = schema.object({
  id: schema.string(),
  messageId: schema.string(),
  channelId: schema.string(),
});

const adAnswerSchema = schema.object({
  ad: schema.nullable(
    schema.object({
      id: schema.string(),
      message: adMessageSchema,
      sandbox: schema.boolean(),
      endsAt: schema.optional(schema.string()),
    }),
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
  endedAds: schema.optional(schema.array(endedAdSchema)),
});

/** The answer to an ad request: an ad or why there is none, how long to wait, what ended. */
export type AdAnswer = Infer<typeof adAnswerSchema>;

/** The endpoints of one server: its on and off switch, its ads and their end. */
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
  confirmRemoved: endpoint({
    method: 'POST',
    path: '/sdk/v1/ads/:adId/removed',
    input: schema.nothing(),
    output: schema.nothing(),
    retry: true,
  }),
};
