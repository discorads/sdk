import { type ErrorCode, fail, failFrom, ok, type Result } from './result.js';
import type { Schema } from './schema.js';

/** The parameters a path such as `/guilds/:guildId` expects. */
export type PathParams<Path extends string> = Path extends `${string}:${infer Name}/${infer Rest}`
  ? { [K in Name | keyof PathParams<`/${Rest}`>]: string }
  : Path extends `${string}:${infer Name}`
    ? { [K in Name]: string }
    : Record<never, never>;

/** One endpoint of an API: where it is, what it takes and answers, whether to repeat it. */
export interface Endpoint<Path extends string, Body, Output> {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: Path;
  input: Schema<Body>;
  output: Schema<Output>;
  retry: boolean;
}

/** Declares an endpoint, keeping its path literal so that its parameters are typed. */
export function endpoint<Path extends string, Body, Output>(
  definition: Endpoint<Path, Body, Output>,
): Endpoint<Path, Body, Output> {
  return definition;
}

/** What a call to an endpoint passes: its path parameters, its query and its body. */
export interface EndpointCall<Path extends string, Body> {
  params: PathParams<Path>;
  query?: Record<string, string> | undefined;
  body: Body;
}

/** Settings shared by every call to one API. */
export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs: number;
  fetch: typeof fetch;
}

const RETRYABLE: ReadonlySet<ErrorCode> = new Set(['NETWORK_ERROR', 'TIMEOUT', 'SERVER_ERROR']);

const STATUS_CODES: Readonly<Record<number, ErrorCode>> = {
  400: 'INVALID_REQUEST',
  401: 'INVALID_API_KEY',
  403: 'APPLICATION_DISABLED',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

function codeForStatus(status: number): ErrorCode {
  return STATUS_CODES[status] ?? (status >= 500 ? 'SERVER_ERROR' : 'INVALID_RESPONSE');
}

function retryAfterSeconds(response: Response): number | undefined {
  const seconds = Number(response.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

function pathFor(path: string, params: Record<string, string>): string {
  return path.replace(/:([A-Za-z]+)/g, (_, name: string) => encodeURIComponent(params[name] ?? ''));
}

function queryFor(query: Record<string, string> | undefined): string {
  const search = new URLSearchParams(query).toString();
  return search === '' ? '' : `?${search}`;
}

/** Calls the endpoints of one API and turns every outcome into a result. */
export abstract class HttpClient {
  protected constructor(private readonly options: HttpClientOptions) {}

  protected abstract authenticate(): Result<Record<string, string>>;

  async call<Path extends string, Body, Output>(
    endpoint: Endpoint<Path, Body, Output>,
    { params, query, body }: EndpointCall<Path, Body>,
  ): Promise<Result<Output>> {
    const identity = this.authenticate();
    if (!identity.success) {
      return identity;
    }
    if (!endpoint.input.accepts(body)) {
      return fail('INVALID_REQUEST', 'The values given do not match what the DiscorAds API takes.');
    }
    const url = `${this.options.baseUrl}${pathFor(endpoint.path, params)}${queryFor(query)}`;
    const init: RequestInit = {
      method: endpoint.method,
      headers: { ...identity.data, 'content-type': 'application/json' },
    };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
    }
    const first = await this.attempt(url, init, endpoint.output);
    if (first.success || !endpoint.retry || !RETRYABLE.has(first.error.code)) {
      return first;
    }
    return this.attempt(url, init, endpoint.output);
  }

  private async attempt<Output>(
    url: string,
    init: RequestInit,
    output: Schema<Output>,
  ): Promise<Result<Output>> {
    try {
      const response = await this.options.fetch(url, {
        ...init,
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
      return await this.read(response, output);
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      return timedOut
        ? failFrom('TIMEOUT', 'The DiscorAds API did not answer in time', error)
        : failFrom('NETWORK_ERROR', 'The DiscorAds API could not be reached', error);
    }
  }

  private async read<Output>(response: Response, output: Schema<Output>): Promise<Result<Output>> {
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
    if (!output.accepts(payload)) {
      return fail('INVALID_RESPONSE', 'The DiscorAds API answered with an unexpected payload.');
    }
    return ok(payload);
  }
}
