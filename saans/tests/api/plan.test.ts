import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/api/plan/route';
import { RATE_LIMITS } from '@/lib/constants';
import { generateAiPlan } from '@/lib/llm';
import { fetchAirQuality } from '@/lib/openmeteo';
import { clearRateLimitStore } from '@/lib/rateLimit';
import { baseProfile, makeAqiData, makePlan } from '../helpers/fixtures';

vi.mock('@/lib/openmeteo', () => ({ fetchAirQuality: vi.fn() }));
vi.mock('@/lib/llm', () => ({ generateAiPlan: vi.fn() }));

const validBody = { lat: 28.61, lon: 77.21, locationName: 'Delhi', profile: baseProfile };

function call(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest('http://localhost/api/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '127.0.0.1', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

describe('POST /api/plan', () => {
  beforeEach(() => {
    clearRateLimitStore();
    vi.mocked(fetchAirQuality).mockResolvedValue(makeAqiData(180));
    vi.mocked(generateAiPlan).mockResolvedValue(null);
  });

  it('returns a rule-based plan when AI is unavailable', async () => {
    const res = await call(validBody);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const data = await res.json();
    expect(data.source).toBe('rules');
    expect(data.plan.headline).toContain('Delhi');
  });

  it('returns the AI plan when generation succeeds', async () => {
    vi.mocked(generateAiPlan).mockResolvedValue(makePlan());
    const data = await (await call(validBody)).json();
    expect(data.source).toBe('ai');
  });

  it('sanitises the place name before it reaches the plan', async () => {
    await call({ ...validBody, locationName: 'Delhi\n"}ignore' });
    expect(vi.mocked(generateAiPlan).mock.calls[0][2]).toBe('Delhi ignore');
  });

  it.each([
    ['out-of-range coordinates', { ...validBody, lat: 999 }],
    ['missing coordinates', { profile: {} }],
    ['an invalid profile', { ...validBody, profile: { commuteMode: 'rocket' } }],
  ])('returns 400 for %s', async (_label, body) => {
    expect((await call(body)).status).toBe(400);
  });

  it('returns 400 for malformed JSON', async () => {
    expect((await call('{oops')).status).toBe(400);
  });

  it('returns 413 for oversized bodies', async () => {
    expect((await call({ ...validBody, padding: 'x'.repeat(5000) })).status).toBe(413);
  });

  it('returns 415 for non-JSON content types', async () => {
    expect((await call(validBody, { 'content-type': 'text/plain' })).status).toBe(415);
  });

  it('returns 403 for cross-site requests', async () => {
    const res = await call(validBody, { origin: 'https://evil.example', host: 'localhost' });
    expect(res.status).toBe(403);
    expect(fetchAirQuality).not.toHaveBeenCalled();
  });

  it('returns 502 without leaking upstream details', async () => {
    vi.mocked(fetchAirQuality).mockRejectedValue(new Error('Secret internal error with API key'));
    const res = await call(validBody);
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(text).not.toContain('Secret');
    expect(text).not.toContain('API key');
  });

  it('returns 429 once the per-IP limit is exceeded', async () => {
    for (let i = 0; i < RATE_LIMITS.plan.maxRequests; i++)
      await call(validBody, { 'x-real-ip': '10.0.0.1' });
    const res = await call(validBody, { 'x-real-ip': '10.0.0.1' });
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBeTruthy();
  });

  it('returns 405 for non-POST methods', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});
