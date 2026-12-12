import { type ErrorCode, fail, ok, type Result } from './result.js';

/** Settings shared by every call to the DiscorAds API. */
export interface HttpOptions {
  apiKey: string | undefined;
  baseUrl: string;
  timeoutMs: number;
  fetch: typeof fetch;
}

/** One call to the API. A retried call must be safe to repeat. */
export interface HttpRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  retry: boolean;
}

const RETRYABLE: ReadonlySet<ErrorCode> = new Set(['NETWORK_ERROR', 'TIMEOUT', 'SERVER_ERROR']);

const STATUS_CODES: Readonly<Record<number, ErrorCode>> = {
  400: 'INVALID_REQUEST',
  401: 'INVALID_API_KEY',
  403: 'APPLICATION_DISABLED',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

function codeForStatus(status: number): ErrorCode {
  const known = STATUS_CODES[status];
  if (known) {
    return known;
  }
  return status >= 500 ? 'SERVER_ERROR' : 'INVALID_RESPONSE';
}

function retryAfterSeconds(response: Response): number | undefined {
  const seconds = Number(response.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

function failFromThrown(error: unknown): Result<never> {
  const timedOut = error instanceof Error && error.name === 'TimeoutError';
  const detail = error instanceof Error ? error.message : String(error);
  return timedOut
    ? fail('TIMEOUT', `The DiscorAds API did not answer in time: ${detail}`)
    : fail('NETWORK_ERROR', `The DiscorAds API could not be reached: ${detail}`);
}

/** Sends authenticated requests and turns every outcome into a result. */
export class HttpClient {
  constructor(private readonly options: HttpOptions) {}

  async send<T>(request: HttpRequest): Promise<Result<T>> {
    if (!this.options.apiKey) {
      return fail('INVALID_API_KEY', 'No API key was given to DiscorAdsClient.');
    }
    const first = await this.attempt<T>(request, this.options.apiKey);
    if (first.success || !request.retry || !RETRYABLE.has(first.error.code)) {
      return first;
    }
    return this.attempt<T>(request, this.options.apiKey);
  }

  private async attempt<T>(request: HttpRequest, apiKey: string): Promise<Result<T>> {
    const init: RequestInit = {
      method: request.method,
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(this.options.timeoutMs),
    };
    if (request.body !== undefined) {
      init.body = JSON.stringify(request.body);
    }
    try {
      const response = await this.options.fetch(`${this.options.baseUrl}${request.path}`, init);
      return await this.read<T>(response);
    } catch (error) {
      return failFromThrown(error);
    }
  }

  private async read<T>(response: Response): Promise<Result<T>> {
    if (!response.ok) {
      return fail(
        codeForStatus(response.status),
        `The DiscorAds API answered with status ${response.status}.`,
        retryAfterSeconds(response),
      );
    }
    const text = await response.text();
    if (text === '') {
      return ok(undefined as T);
    }
    try {
      return ok(JSON.parse(text) as T);
    } catch {
      return fail('INVALID_RESPONSE', 'The DiscorAds API answered with a body that is not JSON.');
    }
  }
}
