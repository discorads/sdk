/** Describes a value the SDK sends or receives, and tells whether a value matches it. */
export interface Schema<T> {
  accepts(value: unknown): value is T;
}

/** The type a schema describes. */
export type Infer<S> = S extends Schema<infer T> ? T : never;

type Shape<T> = { readonly [K in keyof T]: Schema<T[K]> };

function define<T>(test: (value: unknown) => boolean): Schema<T> {
  return { accepts: (value: unknown): value is T => test(value) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The building blocks of every schema of the SDK. */
export const schema = {
  string: () => define<string>((value) => typeof value === 'string'),
  number: () => define<number>((value) => typeof value === 'number' && Number.isFinite(value)),
  boolean: () => define<boolean>((value) => typeof value === 'boolean'),
  literal: <T extends string | number | boolean>(expected: T) =>
    define<T>((value) => value === expected),
  nothing: () => define<undefined>((value) => value === undefined),
  record: () => define<Record<string, unknown>>(isRecord),
  oneOf: <T extends string>(values: readonly T[]) =>
    define<T>((value) => values.some((candidate) => candidate === value)),
  array: <T>(item: Schema<T>) =>
    define<T[]>((value) => Array.isArray(value) && value.every((entry) => item.accepts(entry))),
  object: <T>(shape: Shape<T>) =>
    define<T>(
      (value) =>
        isRecord(value) &&
        Object.entries<Schema<unknown>>(shape).every(([key, field]) => field.accepts(value[key])),
    ),
  nullable: <T>(inner: Schema<T>) =>
    define<T | null>((value) => value === null || inner.accepts(value)),
  optional: <T>(inner: Schema<T>) =>
    define<T | undefined>((value) => value === undefined || inner.accepts(value)),
};
