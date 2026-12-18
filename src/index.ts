export type {
  Ad,
  AdActionRow,
  AdDelivery,
  AdEmbed,
  AdLinkButton,
  AdMessage,
  EndedAd,
  EndedAds,
  GuildContext,
  RequestAdOptions,
  Shards,
} from './ads/ad.schema.js';
export type { Ads } from './ads/ads.resource.js';
export { DiscorAdsClient, type DiscorAdsClientOptions } from './client/discorads.client.js';
export type { Application, ApplicationMode } from './client/discorads.schema.js';
export type { ErrorCode, NoAdReason, Result, SdkError } from './core/result.js';
export type { Guild } from './guilds/guild.schema.js';
export type { Guilds } from './guilds/guilds.resource.js';
