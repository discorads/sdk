import { HttpClient } from './core/http.js';
import type { Result } from './core/result.js';
import { type Application, readApplication } from './resources/applications.js';
import { CooldownCache } from './resources/cooldown.js';
import { GuildClient } from './resources/guilds.js';
import { listTags, type Tag } from './resources/tags.js';

const DEFAULT_BASE_URL = 'https://api.discorads.com';
const DEFAULT_TIMEOUT_MS = 2000;

/** Settings of the client. Only the API key is required. */
export interface DiscorAdsClientOptions {
  apiKey: string | undefined;
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

/** Entry point of the SDK. Its calls never throw: they return a result. */
export class DiscorAdsClient {
  private readonly http: HttpClient;
  private readonly cooldowns = new CooldownCache();

  constructor(options: DiscorAdsClientOptions) {
    this.http = new HttpClient({
      apiKey: options.apiKey,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      fetch: options.fetch ?? fetch,
    });
  }

  /** Scopes the ad operations to one Discord server. */
  guild(guildId: string): GuildClient {
    return new GuildClient(guildId, this.http, this.cooldowns);
  }

  /** Checks the API key and tells which application and mode it belongs to. */
  me(): Promise<Result<Application>> {
    return readApplication(this.http);
  }

  /** Lists the topics an administrator can pick when turning ads on. */
  tags(): Promise<Result<Tag[]>> {
    return listTags(this.http);
  }
}
