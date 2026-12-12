import type { HttpClient } from '../../core/http/http.client.js';
import type { Result } from '../../core/result/result.js';
import type { Guild, GuildSettings } from './guild.interface.js';
import { guildEndpoints } from './guild.schema.js';

/** Reads and changes the ad settings of servers. */
export class GuildService {
  constructor(private readonly http: HttpClient) {}

  enable(guildId: string, settings: GuildSettings): Promise<Result<Guild>> {
    return this.http.call(guildEndpoints.enable, { params: { guildId }, body: settings });
  }

  read(guildId: string): Promise<Result<Guild>> {
    return this.http.call(guildEndpoints.read, { params: { guildId }, body: undefined });
  }

  disable(guildId: string): Promise<Result<void>> {
    return this.http.call(guildEndpoints.disable, { params: { guildId }, body: undefined });
  }
}
