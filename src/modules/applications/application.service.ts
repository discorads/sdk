import type { HttpClient } from '../../core/http/http.client.js';
import type { Result } from '../../core/result/result.js';
import type { Application } from './application.interface.js';
import { applicationEndpoints } from './application.schema.js';

/** Reads the application an API key belongs to. */
export class ApplicationService {
  constructor(private readonly http: HttpClient) {}

  read(): Promise<Result<Application>> {
    return this.http.call(applicationEndpoints.read, { params: {}, body: undefined });
  }
}
