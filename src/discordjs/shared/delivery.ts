import { fail, type Result } from '../../core/result/result.js';

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Reports a message Discord refused. */
export function deliveryFailed(what: string, error: unknown): Result<never> {
  return fail('DELIVERY_FAILED', `${what}: ${describe(error)}`);
}
