import type { Schema } from '../schema/schema.js';

/** The HTTP methods an endpoint can use. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** The parameters a path such as `/guilds/:guildId` expects. */
export type PathParams<Path extends string> = Path extends `${string}:${infer Name}/${infer Rest}`
  ? { [K in Name | keyof PathParams<`/${Rest}`>]: string }
  : Path extends `${string}:${infer Name}`
    ? { [K in Name]: string }
    : Record<never, never>;

/** What defines an endpoint: where it is, what it takes, what it answers, and whether it is safe to repeat. */
export interface EndpointDefinition<Path extends string, Body, Output> {
  method: HttpMethod;
  path: Path;
  input: Schema<Body>;
  output: Schema<Output>;
  retry: boolean;
}

/** One endpoint of an API, with the schemas of its body and of its answer. */
export class Endpoint<Path extends string, Body, Output> {
  readonly method: HttpMethod;
  readonly input: Schema<Body>;
  readonly output: Schema<Output>;
  readonly retry: boolean;
  private readonly path: Path;

  constructor(definition: EndpointDefinition<Path, Body, Output>) {
    this.method = definition.method;
    this.path = definition.path;
    this.input = definition.input;
    this.output = definition.output;
    this.retry = definition.retry;
  }

  /** Builds the path of a call, with its parameters escaped. */
  pathFor(params: PathParams<Path>): string {
    const values: Record<string, string> = params;
    return this.path.replace(/:([A-Za-z]+)/g, (_, name: string) =>
      encodeURIComponent(values[name] ?? ''),
    );
  }
}

/** What a call to an endpoint passes: its path parameters and its body. */
export interface EndpointCall<Path extends string, Body> {
  params: PathParams<Path>;
  body: Body;
}
