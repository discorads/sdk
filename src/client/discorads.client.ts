import { ok, type Result } from '../core/result.js';
import { GuildClient } from '../guilds/guild.client.js';
import { BackendClient } from './backend.client.js';
import { type Application, discoradsEndpoints, type Tag } from './discorads.schema.js';

const DEFAULT_BASE_URL = 'https://api.discorads.com';
const DEFAULT_TIMEOUT_MS = 2000;

/** Settings of the client. Only the API key is required. */
export interface DiscorAdsClientOptions {
  apiKey: string | undefined;
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

/** Entry point of the SDK, holding one client per server. Its calls never throw. */
export class DiscorAdsClient {
  private readonly backend: BackendClient;
  private readonly guilds = new Map<string, GuildClient>();

  constructor(options: DiscorAdsClientOptions) {
    this.backend = new BackendClient({
      apiKey: options.apiKey,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      fetch: options.fetch ?? fetch,
    });
  }

  /** The operations of one Discord server; the same server always gets the same client. */
  guild(guildId: string): GuildClient {
    const known = this.guilds.get(guildId);
    if (known) {
      return known;
    }
    const guild = new GuildClient(this.backend, guildId);
    this.guilds.set(guildId, guild);
    return guild;
  }

  /** Checks the API key and tells which application and mode it belongs to. */
  me(): Promise<Result<Application>> {
    return this.backend.call(discoradsEndpoints.me, { params: {}, body: undefined });
  }

  /** Lists the topics an administrator can pick when turning ads on. */
  async tags(): Promise<Result<Tag[]>> {
    const result = await this.backend.call(discoradsEndpoints.tags, {
      params: {},
      body: undefined,
    });
    return result.success ? ok(result.data.data) : result;
  }
}
