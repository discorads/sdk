import type { HttpClient } from '../core/http.js';
import { fail, type NoAdReason, ok, type Result } from '../core/result.js';
import type { CooldownCache } from './cooldown.js';
import { routes } from './routes.js';

/** A Discord message payload, ready to pass to a send or follow-up call. */
export interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

/** An ad to post, with the call that reports it was posted. */
export interface Ad {
  id: string;
  message: AdMessage;
  sandbox: boolean;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

/** Where the ad ended up once posted. */
export interface AdDelivery {
  messageId: string;
  channelId: string;
}

/** Options of a single ad request. */
export interface RequestAdOptions {
  nsfw?: boolean;
}

/** What an ad request needs besides its options. */
export interface AdRequestContext {
  guildId: string;
  http: HttpClient;
  cooldowns: CooldownCache;
}

interface AdResponse {
  ad: { id: string; message: AdMessage; sandbox: boolean } | null;
  reason?: NoAdReason;
  retryAfterSeconds?: number;
}

const NO_AD_MESSAGES: Readonly<Record<NoAdReason, string>> = {
  COOLDOWN_ACTIVE: 'An ad was shown on this server recently.',
  NO_FILL: 'No ad is available for this server right now.',
  GUILD_NOT_ENABLED: 'An administrator has not turned ads on for this server.',
  CHANNEL_NOT_ELIGIBLE: 'Ads are never shown in age-restricted channels.',
};

function isAdResponse(value: unknown): value is AdResponse {
  if (typeof value !== 'object' || value === null || !('ad' in value)) {
    return false;
  }
  const { ad } = value;
  if (ad === null) {
    return true;
  }
  return typeof ad === 'object' && 'id' in ad && 'message' in ad;
}

function confirmDelivery(
  http: HttpClient,
  adId: string,
  delivery: AdDelivery,
): Promise<Result<void>> {
  return http.send<void>({
    method: 'POST',
    path: routes.adDelivered(adId),
    body: delivery,
    retry: true,
  });
}

function toAd(
  { guildId, http, cooldowns }: AdRequestContext,
  { ad, reason, retryAfterSeconds }: AdResponse,
): Result<Ad> {
  const waitReason = ad ? 'COOLDOWN_ACTIVE' : (reason ?? 'NO_FILL');
  if (retryAfterSeconds) {
    cooldowns.hold(guildId, waitReason, retryAfterSeconds);
  }
  if (!ad) {
    return fail(waitReason, NO_AD_MESSAGES[waitReason], retryAfterSeconds);
  }
  return ok({
    id: ad.id,
    message: ad.message,
    sandbox: ad.sandbox,
    confirm: (delivery) => confirmDelivery(http, ad.id, delivery),
  });
}

/** Asks the API for an ad for one server, unless a wait already applies to it. */
export async function requestAd(
  context: AdRequestContext,
  options: RequestAdOptions,
): Promise<Result<Ad>> {
  if (options.nsfw) {
    return fail('CHANNEL_NOT_ELIGIBLE', NO_AD_MESSAGES.CHANNEL_NOT_ELIGIBLE);
  }
  const hold = context.cooldowns.active(context.guildId);
  if (hold) {
    return fail(hold.reason, NO_AD_MESSAGES[hold.reason], hold.remainingSeconds);
  }
  const response = await context.http.send<unknown>({
    method: 'POST',
    path: routes.guildAds(context.guildId),
    body: {},
    retry: false,
  });
  if (!response.success) {
    return response;
  }
  if (!isAdResponse(response.data)) {
    return fail('INVALID_RESPONSE', 'The DiscorAds API answered with an unexpected ad payload.');
  }
  return toAd(context, response.data);
}
