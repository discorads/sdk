import type { WaitStore } from '../ads/wait.store.js';
import type { HttpClient } from '../core/http.client.js';
import type { Result } from '../core/result.js';
import { type Guild, guildEndpoints } from './guild.schema.js';

/** The off switch of each server: whether sponsored messages are on, and turning them on or off. */
export class Guilds {
  constructor(
    private readonly http: HttpClient,
    private readonly waits: WaitStore,
  ) {}

  /** Tells whether sponsored messages are on for a server, and since when they are off. */
  get(guildId: string): Promise<Result<Guild>> {
    return this.http.call(guildEndpoints.read, { params: { guildId }, body: undefined });
  }

  /** Turns sponsored messages back on for a server. Safe to call again. */
  async enable(guildId: string): Promise<Result<Guild>> {
    const result = await this.http.call(guildEndpoints.enable, {
      params: { guildId },
      body: undefined,
    });
    if (result.success) {
      this.waits.clear(guildId);
    }
    return result;
  }

  /** Turns sponsored messages off for a server. Safe to call again. */
  disable(guildId: string): Promise<Result<void>> {
    return this.http.call(guildEndpoints.disable, { params: { guildId }, body: undefined });
  }
}
