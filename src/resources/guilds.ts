import type { HttpClient } from '../core/http.js';
import type { Result } from '../core/result.js';
import { type Ad, type RequestAdOptions, requestAd } from './ads.js';
import type { CooldownCache } from './cooldown.js';
import { routes } from './routes.js';

/** Languages an audience can be declared in. */
export type GuildLanguage = 'en' | 'fr' | 'es' | 'de' | 'it';

/** What an administrator declares when turning ads on for a server. */
export interface GuildSettings {
  language: GuildLanguage;
  tagIds: string[];
}

/** The ad settings of a server as DiscorAds stores them. */
export interface Guild extends GuildSettings {
  guildId: string;
  enabled: boolean;
}

/** Ad operations for one Discord server. */
export class GuildClient {
  private readonly path: string;

  constructor(
    private readonly guildId: string,
    private readonly http: HttpClient,
    private readonly cooldowns: CooldownCache,
  ) {
    this.path = routes.guild(guildId);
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
  disable(): Promise<Result<void>> {
    return this.http.send<void>({ method: 'DELETE', path: this.path, retry: true });
  }

  /** Asks for an ad to post on the server. Fails with a reason when there is none to show. */
  requestAd(options: RequestAdOptions = {}): Promise<Result<Ad>> {
    return requestAd(
      { guildId: this.guildId, http: this.http, cooldowns: this.cooldowns },
      options,
    );
  }
}
