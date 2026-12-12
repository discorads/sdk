import { BackendClient } from '../api/backend.client.js';
import type { Result } from '../core/result/result.js';
import { AdService } from '../modules/ads/ad.service.js';
import type { Application } from '../modules/applications/application.interface.js';
import { ApplicationService } from '../modules/applications/application.service.js';
import { GuildService } from '../modules/guilds/guild.service.js';
import type { Tag } from '../modules/tags/tag.interface.js';
import { TagService } from '../modules/tags/tag.service.js';
import { GuildClient } from './guild.client.js';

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
  private readonly applications: ApplicationService;
  private readonly topics: TagService;
  private readonly guilds: GuildService;
  private readonly ads: AdService;

  constructor(options: DiscorAdsClientOptions) {
    const backend = new BackendClient({
      apiKey: options.apiKey,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      fetch: options.fetch ?? fetch,
    });
    this.applications = new ApplicationService(backend);
    this.topics = new TagService(backend);
    this.guilds = new GuildService(backend);
    this.ads = new AdService(backend);
  }

  /** Scopes the ad operations to one Discord server. */
  guild(guildId: string): GuildClient {
    return new GuildClient(guildId, this.guilds, this.ads);
  }

  /** Checks the API key and tells which application and mode it belongs to. */
  me(): Promise<Result<Application>> {
    return this.applications.read();
  }

  /** Lists the topics an administrator can pick when turning ads on. */
  tags(): Promise<Result<Tag[]>> {
    return this.topics.list();
  }
}
