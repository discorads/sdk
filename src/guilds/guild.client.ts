import type { HttpClient } from '../core/http.client.js';
import { fail, type NoAdReason, ok, type Result } from '../core/result.js';
import {
  type Ad,
  type AdAnswer,
  type Guild,
  type GuildSettings,
  guildEndpoints,
  type RequestAdOptions,
} from './guild.schema.js';

const NO_AD_MESSAGES: Readonly<Record<NoAdReason, string>> = {
  COOLDOWN_ACTIVE: 'An ad was shown on this server recently.',
  NO_FILL: 'No ad is available for this server right now.',
  GUILD_NOT_ENABLED: 'An administrator has not turned ads on for this server.',
  CHANNEL_NOT_ELIGIBLE: 'Ads are never shown in age-restricted channels.',
};

interface Wait {
  reason: NoAdReason;
  until: number;
}

/** One Discord server: its ad settings, and its ads within the wait the API sets. */
export class GuildClient {
  private readonly params: { guildId: string };
  private wait: Wait | undefined;

  constructor(
    private readonly http: HttpClient,
    guildId: string,
  ) {
    this.params = { guildId };
  }

  /** Turns ads on for the server, or updates its settings. Safe to call again. */
  async enable(settings: GuildSettings): Promise<Result<Guild>> {
    const result = await this.http.call(guildEndpoints.enable, {
      params: this.params,
      body: settings,
    });
    if (result.success) {
      this.wait = undefined;
    }
    return result;
  }

  /** Reads the ad settings of the server. */
  get(): Promise<Result<Guild>> {
    return this.http.call(guildEndpoints.read, { params: this.params, body: undefined });
  }

  /** Turns ads off for the server. */
  disable(): Promise<Result<void>> {
    return this.http.call(guildEndpoints.disable, { params: this.params, body: undefined });
  }

  /** Asks for an ad to post on the server. Fails with a reason when there is none to show. */
  async requestAd(options: RequestAdOptions = {}): Promise<Result<Ad>> {
    if (options.nsfw) {
      return fail('CHANNEL_NOT_ELIGIBLE', NO_AD_MESSAGES.CHANNEL_NOT_ELIGIBLE);
    }
    const remainingMs = (this.wait?.until ?? 0) - Date.now();
    if (this.wait && remainingMs > 0) {
      const { reason } = this.wait;
      return fail(reason, NO_AD_MESSAGES[reason], Math.ceil(remainingMs / 1000));
    }
    const answer = await this.http.call(guildEndpoints.requestAd, {
      params: this.params,
      body: {},
    });
    return answer.success ? this.toAd(answer.data) : answer;
  }

  private toAd({ ad, reason, retryAfterSeconds }: AdAnswer): Result<Ad> {
    const waitReason = ad ? 'COOLDOWN_ACTIVE' : (reason ?? 'NO_FILL');
    if (retryAfterSeconds) {
      this.wait = { reason: waitReason, until: Date.now() + retryAfterSeconds * 1000 };
    }
    if (!ad) {
      return fail(waitReason, NO_AD_MESSAGES[waitReason], retryAfterSeconds);
    }
    return ok({
      ...ad,
      confirm: (delivery) =>
        this.http.call(guildEndpoints.confirmAd, { params: { adId: ad.id }, body: delivery }),
    });
  }
}
