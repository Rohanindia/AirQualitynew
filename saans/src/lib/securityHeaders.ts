/**
 * @file HTTP security headers applied to every route (see `next.config.ts`).
 * Kept in `src/lib` so the policy is unit-tested.
 */

const HSTS_MAX_AGE_SECONDS = 63_072_000;

export interface HeaderEntry {
  key: string;
  value: string;
}

/**
 * Builds the Content-Security-Policy.
 *
 * `'unsafe-inline'` stays in script-src/style-src because Next.js injects
 * inline hydration scripts and components use inline style attributes;
 * every piece of model output is rendered as React text, never as HTML.
 * `'unsafe-eval'` and websocket connections are only allowed in development
 * (React Refresh / HMR). The browser only talks to this origin: all
 * third-party APIs are called server-side.
 *
 * @param isDevelopment - True when running in Next.js dev mode
 * @returns Serialised Content-Security-Policy header value
 */
export function buildContentSecurityPolicy(isDevelopment: boolean): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${isDevelopment ? ' ws: wss:' : ''}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
  ];
  if (!isDevelopment) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

/**
 * Full list of security headers for the given environment.
 * @param isDevelopment - True when running in Next.js dev mode
 * @returns Array of HTTP header name/value pairs
 */
export function buildSecurityHeaders(isDevelopment: boolean): HeaderEntry[] {
  return [
    { key: 'Content-Security-Policy', value: buildContentSecurityPolicy(isDevelopment) },
    {
      key: 'Strict-Transport-Security',
      value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains; preload`,
    },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'geolocation=(self), camera=(), microphone=(), payment=(), usb=(), browsing-topics=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
    { key: 'X-DNS-Prefetch-Control', value: 'off' },
  ];
}
