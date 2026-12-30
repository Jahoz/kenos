// The Observatory's failures (lib/features/observatory/data/
// admin_repository.dart: GuardianAuthException, GuardianForbiddenException).
// The errors are read by `code` and `message` — never by the HTTP
// status, which PostgREST does not promise (supabase_admin_repository.dart
// read them the same way). Each has one code, and the screens give each
// code its word.

export type GuardianCode =
  // The threshold refused these words (bad credentials).
  | 'invalidCredentials'
  // The page has no ether to reach.
  | 'unconfigured'
  // A call without a session.
  | 'noSession'
  // Signed in, but the server does not see a guardian in the JWT — the
  // claim is missing or was revoked (KENOS_FORBIDDEN, errcode 42501 —
  // the anon role cannot even resolve the function: the same code).
  | 'forbidden'
  // The artifact or the shard is no longer there (KENOS_NOT_FOUND).
  | 'notFound'
  // The session is gone (KENOS_UNAUTHENTICATED).
  | 'unauthenticated'
  // Anything else: a road that never answered, an answer that could
  // not be read.
  | 'unreachable';

export class GuardianError extends Error {
  constructor(readonly code: GuardianCode) {
    super(`GuardianException(${code})`);
    this.name = 'GuardianError';
  }
}

function isObject(cause: unknown): cause is Record<string, unknown> {
  return typeof cause === 'object' && cause !== null;
}

/** A field of a failure, read structurally: a PostgREST or Edge failure is a plain object, not always an Error instance (ether/wire.ts measured it live). */
export function fieldOf(cause: unknown, field: string): unknown {
  return isObject(cause) ? cause[field] : undefined;
}

/**
 * What the ether said: `KENOS_FORBIDDEN` or errcode 42501 is a rank the
 * JWT no longer carries; `KENOS_UNAUTHENTICATED`, a session gone;
 * `KENOS_NOT_FOUND`, a row the moon or another hand took away. Anything
 * else is a road that never answered.
 */
export function guardianFailure(cause: unknown): GuardianError {
  if (cause instanceof GuardianError) return cause;
  const raw = fieldOf(cause, 'message');
  const message = typeof raw === 'string' ? raw : cause instanceof Error ? cause.message : '';
  const code = fieldOf(cause, 'code');
  if (message.includes('KENOS_FORBIDDEN') || code === '42501') return new GuardianError('forbidden');
  if (message.includes('KENOS_UNAUTHENTICATED')) return new GuardianError('unauthenticated');
  if (message.includes('KENOS_NOT_FOUND')) return new GuardianError('notFound');
  return new GuardianError('unreachable');
}

/**
 * What the threshold said: gotrue's AuthApiError carries the HTTP status
 * it was answered, and a road that never answered carries status 0
 * (AuthRetryableFetchError). The Dart read every AuthException as
 * refused words — a dead threshold is not a refusal; the port says which.
 */
export function authFailure(cause: unknown): GuardianError {
  if (cause instanceof GuardianError) return cause;
  const status = fieldOf(cause, 'status');
  const name = fieldOf(cause, 'name');
  if (status === 0 || name === 'AuthRetryableFetchError' || cause instanceof TypeError) return new GuardianError('unreachable');
  return new GuardianError('invalidCredentials');
}

/** The Edge's HTTP status when it answered one (FunctionsHttpError carries the Response in `context`); null otherwise. */
export function httpStatusOf(cause: unknown): number | null {
  const status = fieldOf(fieldOf(cause, 'context'), 'status');
  return typeof status === 'number' ? status : null;
}

/** Whether the Edge never answered at all (FunctionsFetchError, or a fetch that threw). */
export function roadFailed(cause: unknown): boolean {
  return fieldOf(cause, 'name') === 'FunctionsFetchError' || cause instanceof TypeError;
}
