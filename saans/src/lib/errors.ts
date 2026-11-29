/**
 * Realm-safe error inspection. `instanceof Error` is unreliable for
 * DOMExceptions created by another realm (e.g. fetch aborts in some
 * runtimes), so these helpers look at the `name` property instead.
 */

/** The `name` of a thrown value, if it has a string one. */
export function errorName(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const { name } = err as { name?: unknown };
  return typeof name === 'string' ? name : undefined;
}

/** True when an operation was cancelled (e.g. the user closed a share sheet). */
export function isAbortError(err: unknown): boolean {
  return errorName(err) === 'AbortError';
}

/** True when a request was cancelled by a timeout or abort signal. */
export function isTimeoutOrAbort(err: unknown): boolean {
  const name = errorName(err);
  return name === 'TimeoutError' || name === 'AbortError';
}
