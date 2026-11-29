import { NextResponse } from 'next/server';
import { CACHE_POLICY, type RateLimitBucket } from './constants';
import { checkRateLimit } from './rateLimit';

/**
 * Server-side helpers shared by the API route handlers.
 */

/** Generic error payload. Never includes stack traces or upstream details. */
export interface ApiErrorBody {
  error: string;
}

/** Headers for responses that may be cached by the CDN. */
export const CDN_CACHE_HEADERS = { 'Cache-Control': CACHE_POLICY.cdnCacheControl } as const;

/** Responses that must never be cached (personalised plans, errors). */
export const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const;

/**
 * Builds a JSON error response with a safe, user-facing message.
 */
export function jsonError(
  message: string,
  status: number,
  headers: Record<string, string> = {},
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: message },
    { status, headers: { ...NO_STORE_HEADERS, ...headers } },
  );
}

/**
 * Best-effort client IP. Vercel sets `x-real-ip` and overwrites
 * `x-forwarded-for`, so neither can be spoofed by the caller there.
 */
export function getClientIp(headers: Headers): string {
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'anonymous';
}

/**
 * Applies the rate limit for `bucket`.
 * @returns A 429 response when the client is over the limit, otherwise null.
 */
export function enforceRateLimit(
  request: Request,
  bucket: RateLimitBucket,
): NextResponse<ApiErrorBody> | null {
  const { allowed, retryAfterMs } = checkRateLimit(getClientIp(request.headers), bucket);
  if (allowed) return null;
  return jsonError('Too many requests. Please wait before trying again.', 429, {
    'Retry-After': Math.ceil(retryAfterMs / 1000).toString(),
  });
}

/**
 * Rejects cross-site POSTs. Browsers always send `Origin` on cross-origin
 * POST requests, so a mismatch with the request host means another site is
 * trying to spend this app's AI quota.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** True when the request declares a JSON body (forces a CORS preflight cross-site). */
export function hasJsonContentType(request: Request): boolean {
  return request.headers.get('content-type')?.toLowerCase().startsWith('application/json') ?? false;
}

/**
 * Reads and parses a JSON body, enforcing a byte limit.
 * @returns The parsed value, or an error response (400 / 413).
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; value: unknown } | { ok: false; response: NextResponse<ApiErrorBody> }> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > maxBytes) {
    return { ok: false, response: jsonError('Request body too large.', 413) };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { ok: false, response: jsonError('Request body too large.', 413) };
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: jsonError('Invalid request body.', 400) };
  }
}
