import type { HttpClient } from '../core/http.client.js';
import { fail, type NoAdReason, ok, type Result } from '../core/result.js';
import {
  type Ad,
  type AdAnswer,
  adEndpoints,
  type EndedAd,
  type EndedAds,
  GUILD_CONTEXT_MAX_LENGTHS,
  type GuildContext,
  type ListedEndedAd,
  type RequestAdOptions,
  type Shards,
} from './ad.schema.js';
import type { WaitStore } from './wait.store.js';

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

/** The ads of the application: request one for a server, hand out and list those that ended. */
export class Ads {
  private readonly endedAds = new Map<string, Map<string, EndedAd>>();

  constructor(
    private readonly http: HttpClient,
    private readonly waits: WaitStore,
  ) {}

  /** Asks for an ad to post on a server, sending what the bot knows about it. */
  async request(guildId: string, options: RequestAdOptions = {}): Promise<Result<Ad>> {
    if (options.nsfw) {
      return fail('CHANNEL_NOT_ELIGIBLE', NO_AD_MESSAGES.CHANNEL_NOT_ELIGIBLE);
    }
    const wait = this.waits.remaining(guildId);
    if (wait) {
      return fail(wait.reason, NO_AD_MESSAGES[wait.reason], wait.seconds);
    }
    const answer = await this.http.call(adEndpoints.request, {
      params: { guildId },
      body: contextBody(options),
    });
    if (!answer.success) {
      return answer;
    }
    this.keepEndedAds(guildId, answer.data.endedAds ?? []);
    return this.toAd(guildId, answer.data);
  }

  /** Hands out, once each, the ended ads of a server whose message the bot should delete. */
  takeEnded(guildId: string): EndedAd[] {
    const taken = [...(this.endedAds.get(guildId)?.values() ?? [])];
    this.endedAds.delete(guildId);
    return taken;
  }

  /** Lists the ended ads on the servers of the shards this process holds, or on every server. */
  async listEnded(shards?: Shards): Promise<Result<EndedAds>> {
    const answer = await this.http.call(adEndpoints.listEnded, {
      params: {},
      query: {
        status: 'ended',
        ...(shards && { shards: shards.ids.join(','), shardCount: String(shards.count) }),
      },
      body: undefined,
    });
    if (!answer.success) {
      return answer;
    }
    return ok({
      ads: answer.data.ads.map((listed) => this.endedAd(listed)),
      retryAfterSeconds: answer.data.retryAfterSeconds,
    });
  }

  private keepEndedAds(guildId: string, listed: NonNullable<AdAnswer['endedAds']>): void {
    if (listed.length === 0) {
      return;
    }
    const kept = this.endedAds.get(guildId) ?? new Map<string, EndedAd>();
    for (const ended of listed) {
      kept.set(ended.id, this.endedAd(ended));
    }
    this.endedAds.set(guildId, kept);
  }

  private endedAd({ id, messageId, channelId }: ListedEndedAd): EndedAd {
    const params = { adId: id };
    return {
      id,
      messageId,
      channelId,
      confirmRemoved: () =>
        this.http.call(adEndpoints.confirmRemoved, { params, body: { status: 'removed' } }),
      reportRemovalFailed: () =>
        this.http.call(adEndpoints.reportRemovalFailed, {
          params,
          body: { status: 'removal_failed' },
        }),
    };
  }

  private toAd(guildId: string, { ad, reason, retryAfterSeconds }: AdAnswer): Result<Ad> {
    const waitReason = ad ? 'COOLDOWN_ACTIVE' : (reason ?? 'NO_FILL');
    if (retryAfterSeconds) {
      this.waits.start(guildId, waitReason, retryAfterSeconds);
    }
    if (!ad) {
      return fail(waitReason, NO_AD_MESSAGES[waitReason], retryAfterSeconds);
    }
    return ok({
      ...ad,
      confirm: (delivery) =>
        this.http.call(adEndpoints.confirmDelivered, {
          params: { adId: ad.id },
          body: {
            status: 'delivered',
            messageId: delivery.messageId,
            channelId: delivery.channelId,
          },
        }),
    });
  }
}
