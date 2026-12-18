import { Ads } from '../ads/ads.resource.js';
import { WaitStore } from '../ads/wait.store.js';
import type { Result } from '../core/result.js';
import { Guilds } from '../guilds/guilds.resource.js';
import { BackendClient } from './backend.client.js';
import { type Application, discoradsEndpoints } from './discorads.schema.js';

const DEFAULT_BASE_URL = 'https://api.discorads.com';
const DEFAULT_TIMEOUT_MS = 2000;

/** Settings of the client. Only the API key is required. */
export interface DiscorAdsClientOptions {
  apiKey: string | undefined;
  baseUrl?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

/** Entry point of the SDK: the ads, the off switch of each server, the application. Never throws. */
export class DiscorAdsClient {
  /** Request an ad for a server, and take the ads that ended there. */
  readonly ads: Ads;
  /** Read and turn sponsored messages on or off for a server. */
  readonly guilds: Guilds;
  private readonly backend: BackendClient;

  constructor(options: DiscorAdsClientOptions) {
    this.backend = new BackendClient({
      apiKey: options.apiKey,
      baseUrl: (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      fetch: options.fetch ?? fetch,
    });
    const waits = new WaitStore();
    this.ads = new Ads(this.backend, waits);
    this.guilds = new Guilds(this.backend, waits);
  }

  /** Checks the API key and tells which application and mode it belongs to. */
  me(): Promise<Result<Application>> {
    return this.backend.call(discoradsEndpoints.me, { params: {}, body: undefined });
  }
}
