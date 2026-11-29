import { RATE_LIMITS, RATE_LIMIT_MAX_TRACKED_CLIENTS, type RateLimitBucket } from './constants';

/** Outcome of a rate-limit check. */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

/**
 * In-memory sliding-window store: `${bucket}:${clientId}` → request timestamps.
 *
 * @remarks Per serverless instance and reset on cold start. For multi-region
 * production traffic replace with a shared store (e.g. Upstash Redis).
 */
const store = new Map<string, number[]>();

/** Drops clients with no requests in the current window, then the oldest if still full. */
function evictIfFull(now: number): void {
  if (store.size < RATE_LIMIT_MAX_TRACKED_CLIENTS) return;
  const longestWindow = Math.max(...Object.values(RATE_LIMITS).map(c => c.windowMs));
  for (const [key, timestamps] of store) {
    const newest = timestamps[timestamps.length - 1];
    if (now - newest >= longestWindow) store.delete(key);
  }
  while (store.size >= RATE_LIMIT_MAX_TRACKED_CLIENTS) {
    const oldestKey = store.keys().next().value as string;
    store.delete(oldestKey);
  }
}

/**
 * Records a request and reports whether it is within the bucket's limit.
 * @param clientId - Client identifier (normally the IP address)
 * @param bucket - Which limit to apply
 */
export function checkRateLimit(clientId: string, bucket: RateLimitBucket): RateLimitResult {
  const { windowMs, maxRequests } = RATE_LIMITS[bucket];
  const now = Date.now();
  const key = `${bucket}:${clientId}`;

  const recent = (store.get(key) ?? []).filter(t => now - t < windowMs);

  if (recent.length >= maxRequests) {
    store.set(key, recent);
    return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, recent[0] + windowMs - now) };
  }

  if (!store.has(key)) evictIfFull(now);
  recent.push(now);
  store.set(key, recent);
  return { allowed: true, remaining: maxRequests - recent.length, retryAfterMs: 0 };
}

/** Number of clients currently tracked (for tests and diagnostics). */
export function getTrackedClientCount(): number {
  return store.size;
}

/** Clears the store (for tests). */
export function clearRateLimitStore(): void {
  store.clear();
}
