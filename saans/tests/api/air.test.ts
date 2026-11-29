import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST, PUT, PATCH, DELETE } from '@/app/api/air/route';
import { RATE_LIMITS } from '@/lib/constants';
import { fetchAirQuality } from '@/lib/openmeteo';
import { clearRateLimitStore } from '@/lib/rateLimit';
import { makeAqiData } from '../helpers/fixtures';

vi.mock('@/lib/openmeteo', () => ({ fetchAirQuality: vi.fn() }));

const call = (query: string, ip = '1.2.3.4') =>
  GET(new NextRequest(`http://localhost/api/air${query}`, { headers: { 'x-real-ip': ip } }));

describe('GET /api/air', () => {
  beforeEach(() => {
    clearRateLimitStore();
    vi.mocked(fetchAirQuality).mockResolvedValue(makeAqiData(120));
  });

  it('returns cacheable air quality data', async () => {
    const res = await call('?lat=28.61&lon=77.21');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=600');
    expect((await res.json()).current.us_aqi).toBe(120);
    expect(fetchAirQuality).toHaveBeenCalledWith(28.61, 77.21);
  });

  it.each(['', '?lat=28.61', '?lat=abc&lon=1', '?lat=91&lon=0'])(
    'rejects %s with 400',
    async query => {
      expect((await call(query)).status).toBe(400);
    },
  );

  it('returns 502 when the upstream fails', async () => {
    vi.mocked(fetchAirQuality).mockRejectedValue(new Error('down'));
    expect((await call('?lat=1&lon=1')).status).toBe(502);
  });

  it('rate limits per IP', async () => {
    for (let i = 0; i < RATE_LIMITS.general.maxRequests; i++) await call('?lat=1&lon=1', '9.9.9.9');
    expect((await call('?lat=1&lon=1', '9.9.9.9')).status).toBe(429);
  });

  it.each([
    ['POST', POST],
    ['PUT', PUT],
    ['PATCH', PATCH],
    ['DELETE', DELETE],
  ])('returns 405 for %s requests', async (_method, handler) => {
    const res = await handler();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET');
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});
