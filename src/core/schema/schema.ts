/** Describes a value the SDK sends or receives, and tells whether a value matches it. */
export abstract class Schema<T> {
  abstract accepts(value: unknown): value is T;
}

/** The type a schema describes. */
export type Infer<S> = S extends Schema<infer T> ? T : never;

type Shape<T> = { readonly [K in keyof T]: Schema<T[K]> };

class StringSchema extends Schema<string> {
  accepts(value: unknown): value is string {
    return typeof value === 'string';
  }
}

class NumberSchema extends Schema<number> {
  accepts(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
  }
}

class BooleanSchema extends Schema<boolean> {
  accepts(value: unknown): value is boolean {
    return typeof value === 'boolean';
  }
}

class NothingSchema extends Schema<undefined> {
  accepts(value: unknown): value is undefined {
    return value === undefined;
  }
}

class OneOfSchema<T extends string> extends Schema<T> {
  constructor(private readonly values: readonly T[]) {
    super();
  }

  accepts(value: unknown): value is T {
    return this.values.some((candidate) => candidate === value);
  }
}

class RecordSchema extends Schema<Record<string, unknown>> {
  accepts(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}

class ArraySchema<T> extends Schema<T[]> {
  constructor(private readonly item: Schema<T>) {
    super();
  }

  accepts(value: unknown): value is T[] {
    return Array.isArray(value) && value.every((entry) => this.item.accepts(entry));
  }
}

class ObjectSchema<T> extends Schema<T> {
  private readonly record = new RecordSchema();

  constructor(private readonly shape: Shape<T>) {
    super();
  }

  accepts(value: unknown): value is T {
    if (!this.record.accepts(value)) {
      return false;
    }
    return Object.entries<Schema<unknown>>(this.shape).every(([key, schema]) =>
      schema.accepts(value[key]),
    );
  }
}

class NullableSchema<T> extends Schema<T | null> {
  constructor(private readonly inner: Schema<T>) {
    super();
  }

  accepts(value: unknown): value is T | null {
    return value === null || this.inner.accepts(value);
  }
}

class OptionalSchema<T> extends Schema<T | undefined> {
  constructor(private readonly inner: Schema<T>) {
    super();
  }

  accepts(value: unknown): value is T | undefined {
    return value === undefined || this.inner.accepts(value);
  }
}

/** The building blocks of every schema of the SDK. */
export const schema = {
  string: (): Schema<string> => new StringSchema(),
  number: (): Schema<number> => new NumberSchema(),
  boolean: (): Schema<boolean> => new BooleanSchema(),
  nothing: (): Schema<undefined> => new NothingSchema(),
  record: (): Schema<Record<string, unknown>> => new RecordSchema(),
  oneOf: <T extends string>(values: readonly T[]): Schema<T> => new OneOfSchema(values),
  array: <T>(item: Schema<T>): Schema<T[]> => new ArraySchema(item),
  object: <T>(shape: Shape<T>): Schema<T> => new ObjectSchema(shape),
  nullable: <T>(inner: Schema<T>): Schema<T | null> => new NullableSchema(inner),
  optional: <T>(inner: Schema<T>): Schema<T | undefined> => new OptionalSchema(inner),
};
