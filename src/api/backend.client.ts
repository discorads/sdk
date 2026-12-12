import { HttpClient, type HttpClientOptions } from '../core/http/http.client.js';
import { fail, ok, type Result } from '../core/result/result.js';

/** Settings of the client of the DiscorAds backend. */
export interface BackendClientOptions extends HttpClientOptions {
  apiKey: string | undefined;
}

/** Calls the DiscorAds backend, identified by the API key of the application. */
export class BackendClient extends HttpClient {
  private readonly apiKey: string | undefined;

  constructor({ apiKey, ...options }: BackendClientOptions) {
    super(options);
    this.apiKey = apiKey;
  }

  protected authenticate(): Result<Record<string, string>> {
    if (!this.apiKey) {
      return fail('INVALID_API_KEY', 'No API key was given to DiscorAdsClient.');
    }
    return ok({ authorization: `Bearer ${this.apiKey}` });
  }
}
