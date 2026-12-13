import type { HttpClient } from '../core/http.client.js';
import { fail, type NoAdReason, ok, type Result } from '../core/result.js';
import {
  type Ad,
  type AdAnswer,
  GUILD_CONTEXT_MAX_LENGTHS,
  type Guild,
  type GuildContext,
  guildEndpoints,
  type RequestAdOptions,
} from './guild.schema.js';

const NO_AD_MESSAGES: Readonly<Record<NoAdReason, string>> = {
  COOLDOWN_ACTIVE: 'An ad was shown on this server recently.',
  NO_FILL: 'No ad is available for this server right now.',
  GUILD_NOT_ENABLED: 'An administrator turned sponsored messages off on this server.',
  CHANNEL_NOT_ELIGIBLE: 'Ads are never shown in age-restricted channels.',
};

function truncate(text: string, maxLength: number): string {
  const cut = text.slice(0, maxLength);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

function contextBody({ locale, name, description, memberCount }: RequestAdOptions): GuildContext {
  return {
    locale: locale && truncate(locale, GUILD_CONTEXT_MAX_LENGTHS.locale),
    name: name && truncate(name, GUILD_CONTEXT_MAX_LENGTHS.name),
    description: description && truncate(description, GUILD_CONTEXT_MAX_LENGTHS.description),
    memberCount,
  };
}

interface Wait {
  reason: NoAdReason;
  until: number;
}

/** One Discord server: its on and off switch, and its ads within the wait the API sets. */
export class GuildClient {
  private readonly params: { guildId: string };
  private wait: Wait | undefined;

  constructor(
    private readonly http: HttpClient,
    guildId: string,
  ) {
    this.params = { guildId };
  }

  /** Turns sponsored messages back on for the server. Safe to call again. */
  async enable(): Promise<Result<Guild>> {
    const result = await this.http.call(guildEndpoints.enable, {
      params: this.params,
      body: undefined,
    });
    if (result.success) {
      this.wait = undefined;
    }
    return result;
  }

  /** Tells whether sponsored messages are on for the server. */
  get(): Promise<Result<Guild>> {
    return this.http.call(guildEndpoints.read, { params: this.params, body: undefined });
  }

  /** Turns sponsored messages off for the server. Safe to call again. */
  disable(): Promise<Result<void>> {
    return this.http.call(guildEndpoints.disable, { params: this.params, body: undefined });
  }

  /** Asks for an ad to post on the server, sending what the bot knows about it. */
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
      body: contextBody(options),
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
