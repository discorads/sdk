import type { HttpClient } from '../../core/http/http.client.js';
import { fail, type NoAdReason, ok, type Result } from '../../core/result/result.js';
import type { Ad, AdDelivery, RequestAdOptions } from './ad.interface.js';
import { type AdResponse, adEndpoints } from './ad.schema.js';
import { AdCooldownCache } from './ad-cooldown.cache.js';

const NO_AD_MESSAGES: Readonly<Record<NoAdReason, string>> = {
  COOLDOWN_ACTIVE: 'An ad was shown on this server recently.',
  NO_FILL: 'No ad is available for this server right now.',
  GUILD_NOT_ENABLED: 'An administrator has not turned ads on for this server.',
  CHANNEL_NOT_ELIGIBLE: 'Ads are never shown in age-restricted channels.',
};

/** Requests ads and confirms their delivery, respecting the wait the API asks for. */
export class AdService {
  private readonly cooldowns = new AdCooldownCache();

  constructor(private readonly http: HttpClient) {}

  /** Asks for an ad for one server, unless a wait already applies to it. */
  async request(guildId: string, options: RequestAdOptions): Promise<Result<Ad>> {
    if (options.nsfw) {
      return fail('CHANNEL_NOT_ELIGIBLE', NO_AD_MESSAGES.CHANNEL_NOT_ELIGIBLE);
    }
    const hold = this.cooldowns.active(guildId);
    if (hold) {
      return fail(hold.reason, NO_AD_MESSAGES[hold.reason], hold.remainingSeconds);
    }
    const response = await this.http.call(adEndpoints.request, { params: { guildId }, body: {} });
    return response.success ? this.toAd(guildId, response.data) : response;
  }

  /** Forgets the wait of a server, so its next request reaches the API. */
  forgetWait(guildId: string): void {
    this.cooldowns.release(guildId);
  }

  private toAd(guildId: string, { ad, reason, retryAfterSeconds }: AdResponse): Result<Ad> {
    const waitReason = ad ? 'COOLDOWN_ACTIVE' : (reason ?? 'NO_FILL');
    if (retryAfterSeconds) {
      this.cooldowns.hold(guildId, waitReason, retryAfterSeconds);
    }
    if (!ad) {
      return fail(waitReason, NO_AD_MESSAGES[waitReason], retryAfterSeconds);
    }
    return ok({ ...ad, confirm: (delivery) => this.confirm(ad.id, delivery) });
  }

  private confirm(adId: string, delivery: AdDelivery): Promise<Result<void>> {
    return this.http.call(adEndpoints.confirm, { params: { adId }, body: delivery });
  }
}
