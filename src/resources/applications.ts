import type { HttpClient } from '../core/http.js';
import type { Result } from '../core/result.js';
import { routes } from './routes.js';

/** Whether a key serves real ads or sandbox ads. */
export type ApplicationMode = 'live' | 'test';

/** The application an API key belongs to. */
export interface Application {
  id: string;
  name: string;
  mode: ApplicationMode;
}

/** Reads the application the API key belongs to. */
export function readApplication(http: HttpClient): Promise<Result<Application>> {
  return http.send<Application>({ method: 'GET', path: routes.application, retry: true });
}
