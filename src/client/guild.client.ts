import type { Result } from '../core/result/result.js';
import type { Ad, RequestAdOptions } from '../modules/ads/ad.interface.js';
import type { AdService } from '../modules/ads/ad.service.js';
import type { Guild, GuildSettings } from '../modules/guilds/guild.interface.js';
import type { GuildService } from '../modules/guilds/guild.service.js';

/** Ad operations for one Discord server. */
export class GuildClient {
  constructor(
    private readonly guildId: string,
    private readonly guilds: GuildService,
    private readonly ads: AdService,
  ) {}

  /** Turns ads on for the server, or updates its settings. Safe to call again. */
  async enable(settings: GuildSettings): Promise<Result<Guild>> {
    const result = await this.guilds.enable(this.guildId, settings);
    if (result.success) {
      this.ads.forgetWait(this.guildId);
    }
    return result;
  }

  /** Reads the ad settings of the server. */
  get(): Promise<Result<Guild>> {
    return this.guilds.read(this.guildId);
  }

  /** Turns ads off for the server. */
  disable(): Promise<Result<void>> {
    return this.guilds.disable(this.guildId);
  }

  /** Asks for an ad to post on the server. Fails with a reason when there is none to show. */
  requestAd(options: RequestAdOptions = {}): Promise<Result<Ad>> {
    return this.ads.request(this.guildId, options);
  }
}
