import { Endpoint } from '../../core/http/endpoint.js';
import type { NoAdReason } from '../../core/result/result.js';
import { type Infer, type Schema, schema } from '../../core/schema/schema.js';
import type { AdDelivery, AdMessage } from './ad.interface.js';

const NO_AD_REASONS: readonly NoAdReason[] = [
  'COOLDOWN_ACTIVE',
  'NO_FILL',
  'GUILD_NOT_ENABLED',
  'CHANNEL_NOT_ELIGIBLE',
];

/** The message of an ad as the API renders it. */
export const adMessageSchema: Schema<AdMessage> = schema.object({
  embeds: schema.array(schema.record()),
  components: schema.array(schema.record()),
});

/** Where an ad was posted, as the bot reports it. */
export const adDeliverySchema: Schema<AdDelivery> = schema.object({
  messageId: schema.string(),
  channelId: schema.string(),
});

/** The answer to an ad request: an ad, or the reason there is none, and how long to wait. */
export const adResponseSchema = schema.object({
  ad: schema.nullable(
    schema.object({
      id: schema.string(),
      message: adMessageSchema,
      sandbox: schema.boolean(),
    }),
  ),
  reason: schema.optional(schema.oneOf(NO_AD_REASONS)),
  retryAfterSeconds: schema.optional(schema.number()),
});

/** The answer to an ad request. */
export type AdResponse = Infer<typeof adResponseSchema>;

/** The endpoints about ads. */
export const adEndpoints = {
  request: new Endpoint({
    method: 'POST',
    path: '/sdk/v1/guilds/:guildId/ads',
    input: schema.record(),
    output: adResponseSchema,
    retry: false,
  }),
  confirm: new Endpoint({
    method: 'POST',
    path: '/sdk/v1/ads/:adId/delivered',
    input: adDeliverySchema,
    output: schema.nothing(),
    retry: true,
  }),
};
