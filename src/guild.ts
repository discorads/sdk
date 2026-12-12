import type { CooldownCache } from './cooldown.js';
import type { HttpClient } from './http.js';
import { fail, type NoAdReason, ok, type Result } from './result.js';
import type { Ad, AdDelivery, AdMessage, Guild, GuildSettings, RequestAdOptions } from './types.js';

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

/** Ad operations for one Discord server. */
export class GuildClient {
  private readonly path: string;

  constructor(
    private readonly guildId: string,
    private readonly http: HttpClient,
    private readonly cooldowns: CooldownCache,
  ) {
    this.path = `/sdk/v1/guilds/${encodeURIComponent(guildId)}`;
  }

  /** Turns ads on for the server, or updates its settings. Safe to call again. */
  async enable(settings: GuildSettings): Promise<Result<Guild>> {
    const result = await this.http.send<Guild>({
      method: 'PUT',
      path: this.path,
      body: settings,
      retry: true,
    });
    if (result.success) {
      this.cooldowns.release(this.guildId);
    }
    return result;
  }

  /** Reads the ad settings of the server. */
  get(): Promise<Result<Guild>> {
    return this.http.send<Guild>({ method: 'GET', path: this.path, retry: true });
  }

  /** Turns ads off for the server. */
  async disable(): Promise<Result<void>> {
    const result = await this.http.send<void>({ method: 'DELETE', path: this.path, retry: true });
    if (result.success) {
      this.cooldowns.release(this.guildId);
    }
    return result;
  }

  /** Asks for an ad to post on the server. Fails with a reason when there is none to show. */
  async requestAd(options: RequestAdOptions = {}): Promise<Result<Ad>> {
    if (options.nsfw) {
      return fail('CHANNEL_NOT_ELIGIBLE', NO_AD_MESSAGES.CHANNEL_NOT_ELIGIBLE);
    }
    const hold = this.cooldowns.active(this.guildId);
    if (hold) {
      return fail(hold.reason, NO_AD_MESSAGES[hold.reason], hold.remainingSeconds);
    }
    const response = await this.http.send<unknown>({
      method: 'POST',
      path: `${this.path}/ads`,
      body: {},
      retry: false,
    });
    if (!response.success) {
      return response;
    }
    if (!isAdResponse(response.data)) {
      return fail('INVALID_RESPONSE', 'The DiscorAds API answered with an unexpected ad payload.');
    }
    return this.toAd(response.data);
  }

  private toAd({ ad, reason, retryAfterSeconds }: AdResponse): Result<Ad> {
    const waitReason = ad ? 'COOLDOWN_ACTIVE' : (reason ?? 'NO_FILL');
    if (retryAfterSeconds) {
      this.cooldowns.hold(this.guildId, waitReason, retryAfterSeconds);
    }
    if (!ad) {
      return fail(waitReason, NO_AD_MESSAGES[waitReason], retryAfterSeconds);
    }
    return ok({
      id: ad.id,
      message: ad.message,
      sandbox: ad.sandbox,
      confirm: (delivery) => this.confirm(ad.id, delivery),
    });
  }

  private confirm(adId: string, delivery: AdDelivery): Promise<Result<void>> {
    return this.http.send<void>({
      method: 'POST',
      path: `/sdk/v1/ads/${encodeURIComponent(adId)}/delivered`,
      body: delivery,
      retry: true,
    });
  }
}
