import { beforeEach, describe, expect, it } from 'vitest';
import { RATE_LIMITS } from '@/lib/constants';
import {
  enforceRateLimit,
  getClientIp,
  hasJsonContentType,
  isSameOrigin,
  jsonError,
  readJsonBody,
} from '@/lib/http';
import { clearRateLimitStore } from '@/lib/rateLimit';

const request = (headers: Record<string, string> = {}, body?: string) =>
  new Request('http://localhost/api/test', { method: body ? 'POST' : 'GET', headers, body });

describe('jsonError', () => {
  it('returns a non-cacheable JSON error', async () => {
    const res = jsonError('Nope', 418, { 'X-Test': '1' });
    expect(res.status).toBe(418);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Test')).toBe('1');
    expect(await res.json()).toEqual({ error: 'Nope' });
  });
});

describe('getClientIp', () => {
  it('prefers x-real-ip, then the first x-forwarded-for hop', () => {
    expect(
      getClientIp(new Headers({ 'x-real-ip': ' 9.9.9.9 ', 'x-forwarded-for': '1.1.1.1' })),
    ).toBe('9.9.9.9');
    expect(getClientIp(new Headers({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
    expect(getClientIp(new Headers())).toBe('anonymous');
  });
});

describe('enforceRateLimit', () => {
  beforeEach(() => clearRateLimitStore());

  it('returns null under the limit and a 429 with Retry-After over it', async () => {
    const req = request({ 'x-real-ip': '5.5.5.5' });
    for (let i = 0; i < RATE_LIMITS.plan.maxRequests; i++)
      expect(enforceRateLimit(req, 'plan')).toBeNull();
    const res = enforceRateLimit(req, 'plan');
    expect(res?.status).toBe(429);
    expect(Number(res?.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

describe('isSameOrigin', () => {
  it('allows requests without an Origin header', () => {
    expect(isSameOrigin(request())).toBe(true);
  });

  it('compares Origin with Host or X-Forwarded-Host', () => {
    expect(isSameOrigin(request({ origin: 'https://saans.app', host: 'saans.app' }))).toBe(true);
    expect(
      isSameOrigin(request({ origin: 'https://saans.app', 'x-forwarded-host': 'saans.app' })),
    ).toBe(true);
    expect(isSameOrigin(request({ origin: 'https://evil.example', host: 'saans.app' }))).toBe(
      false,
    );
  });

  it('rejects malformed origins', () => {
    expect(isSameOrigin(request({ origin: 'not a url', host: 'saans.app' }))).toBe(false);
  });
});

describe('hasJsonContentType', () => {
  it('detects JSON bodies', () => {
    expect(hasJsonContentType(request({ 'content-type': 'Application/JSON; charset=utf-8' }))).toBe(
      true,
    );
    expect(hasJsonContentType(request({ 'content-type': 'text/plain' }))).toBe(false);
    expect(hasJsonContentType(request())).toBe(false);
  });
});

describe('readJsonBody', () => {
  it('parses valid JSON', async () => {
    expect(await readJsonBody(request({}, '{"a":1}'), 100)).toEqual({ ok: true, value: { a: 1 } });
  });

  it('rejects bodies whose declared length is too large', async () => {
    const result = await readJsonBody(request({ 'content-length': '5000' }, '{}'), 100);
    expect(result.ok || result.response.status).toBe(413);
  });

  it('rejects oversized bodies without a declared length', async () => {
    const result = await readJsonBody(request({}, JSON.stringify({ a: 'x'.repeat(200) })), 100);
    expect(result.ok || result.response.status).toBe(413);
  });

  it('rejects malformed JSON', async () => {
    const result = await readJsonBody(request({}, '{oops'), 100);
    expect(result.ok || result.response.status).toBe(400);
  });
});
