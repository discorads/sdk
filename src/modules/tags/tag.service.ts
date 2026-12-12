import type { HttpClient } from '../../core/http/http.client.js';
import { ok, type Result } from '../../core/result/result.js';
import type { Tag } from './tag.interface.js';
import { tagEndpoints } from './tag.schema.js';

/** Lists the topics DiscorAds knows. */
export class TagService {
  constructor(private readonly http: HttpClient) {}

  async list(): Promise<Result<Tag[]>> {
    const result = await this.http.call(tagEndpoints.list, { params: {}, body: undefined });
    return result.success ? ok(result.data.data) : result;
  }
}
