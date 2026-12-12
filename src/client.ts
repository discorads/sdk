import { CooldownCache } from './cooldown.js';
import { GuildClient } from './guild.js';
import { HttpClient } from './http.js';
import { ok, type Result } from './result.js';
import type { Application, Tag } from './types.js';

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
    return this.http.send<Application>({ method: 'GET', path: '/sdk/v1/me', retry: true });
  }

  /** Lists the topics an administrator can pick when turning ads on. */
  async tags(): Promise<Result<Tag[]>> {
    const result = await this.http.send<{ data: Tag[] }>({
      method: 'GET',
      path: '/sdk/v1/tags',
      retry: true,
    });
    return result.success ? ok(result.data.data) : result;
  }
}
