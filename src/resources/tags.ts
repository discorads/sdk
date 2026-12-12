import type { HttpClient } from '../core/http.js';
import { ok, type Result } from '../core/result.js';
import { routes } from './routes.js';

/** A topic a server administrator can pick to describe the audience. */
export interface Tag {
  id: string;
  name: string;
}

/** Lists the topics DiscorAds knows. */
export async function listTags(http: HttpClient): Promise<Result<Tag[]>> {
  const result = await http.send<{ data: Tag[] }>({
    method: 'GET',
    path: routes.tags,
    retry: true,
  });
  return result.success ? ok(result.data.data) : result;
}
