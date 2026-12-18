/** Reasons for which no ad is shown although the request itself went through. */
export type NoAdReason =
  'COOLDOWN_ACTIVE' | 'NO_FILL' | 'GUILD_NOT_ENABLED' | 'CHANNEL_NOT_ELIGIBLE';

/** Every code a failed call can carry. */
export type ErrorCode =
  | NoAdReason
  | 'INVALID_API_KEY'
  | 'APPLICATION_DISABLED'
  | 'INVALID_REQUEST'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'DELIVERY_FAILED'
  | 'REGISTRATION_FAILED';

/** Describes why a call did not succeed, and when to try again if known. */
export interface SdkError {
  code: ErrorCode;
  message: string;
  retryAfterSeconds?: number;
}

/** Outcome of every SDK call: the value, or the reason there is none. */
export type Result<T> = { success: true; data: T } | { success: false; error: SdkError };

/** Wraps a value in a successful result. */
export function ok<T>(data: T): Result<T> {
  return { success: true, data };
}

/** Builds a failed result. */
export function fail(code: ErrorCode, message: string, retryAfterSeconds?: number): Result<never> {
  if (retryAfterSeconds === undefined) {
    return { success: false, error: { code, message } };
  }
  return { success: false, error: { code, message, retryAfterSeconds } };
}

/** Builds a failed result from something that was thrown, keeping its message. */
export function failFrom(code: ErrorCode, what: string, error: unknown): Result<never> {
  return fail(code, `${what}: ${error instanceof Error ? error.message : String(error)}`);
}
