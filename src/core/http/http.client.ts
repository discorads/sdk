import { type ErrorCode, fail, ok, type Result } from '../result/result.js';
import type { Endpoint, EndpointCall } from './endpoint.js';

/** Settings shared by every call to one API. */
export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs: number;
  fetch: typeof fetch;
}

interface PreparedRequest {
  method: string;
  path: string;
  body: unknown;
  headers: Record<string, string>;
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

/** Calls the endpoints of one API and turns every outcome into a result. */
export abstract class HttpClient {
  protected constructor(private readonly options: HttpClientOptions) {}

  /** The headers that identify the caller, or the reason it cannot be identified. */
  protected abstract authenticate(): Result<Record<string, string>>;

  /** Calls an endpoint: checks the body, sends it, and checks the answer against its schema. */
  async call<Path extends string, Body, Output>(
    endpoint: Endpoint<Path, Body, Output>,
    { params, body }: EndpointCall<Path, Body>,
  ): Promise<Result<Output>> {
    const identity = this.authenticate();
    if (!identity.success) {
      return identity;
    }
    if (!endpoint.input.accepts(body)) {
      return fail('INVALID_REQUEST', 'The values given do not match what the DiscorAds API takes.');
    }
    const request: PreparedRequest = {
      method: endpoint.method,
      path: endpoint.pathFor(params),
      body,
      headers: { ...identity.data, 'content-type': 'application/json' },
    };
    const first = await this.attempt(endpoint, request);
    if (first.success || !endpoint.retry || !RETRYABLE.has(first.error.code)) {
      return first;
    }
    return this.attempt(endpoint, request);
  }

  private async attempt<Path extends string, Body, Output>(
    endpoint: Endpoint<Path, Body, Output>,
    request: PreparedRequest,
  ): Promise<Result<Output>> {
    const init: RequestInit = {
      method: request.method,
      headers: request.headers,
      signal: AbortSignal.timeout(this.options.timeoutMs),
    };
    if (request.body !== undefined) {
      init.body = JSON.stringify(request.body);
    }
    try {
      const response = await this.options.fetch(`${this.options.baseUrl}${request.path}`, init);
      return await this.read(endpoint, response);
    } catch (error) {
      return failFromThrown(error);
    }
  }

  private async read<Path extends string, Body, Output>(
    endpoint: Endpoint<Path, Body, Output>,
    response: Response,
  ): Promise<Result<Output>> {
    if (!response.ok) {
      return fail(
        codeForStatus(response.status),
        `The DiscorAds API answered with status ${response.status}.`,
        retryAfterSeconds(response),
      );
    }
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text === '' ? undefined : JSON.parse(text);
    } catch {
      return fail('INVALID_RESPONSE', 'The DiscorAds API answered with a body that is not JSON.');
    }
    if (!endpoint.output.accepts(payload)) {
      return fail('INVALID_RESPONSE', 'The DiscorAds API answered with an unexpected payload.');
    }
    return ok(payload);
  }
}
