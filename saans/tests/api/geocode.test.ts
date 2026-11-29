import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/api/geocode/route';
import { RATE_LIMITS } from '@/lib/constants';
import { searchLocations } from '@/lib/openmeteo';
import { clearRateLimitStore } from '@/lib/rateLimit';

vi.mock('@/lib/openmeteo', () => ({ searchLocations: vi.fn() }));

const call = (query: string, ip = '1.2.3.4') =>
  GET(new NextRequest(`http://localhost/api/geocode${query}`, { headers: { 'x-real-ip': ip } }));

describe('GET /api/geocode', () => {
  beforeEach(() => {
    clearRateLimitStore();
    vi.mocked(searchLocations).mockResolvedValue([
      { id: 1, name: 'Pune', latitude: 18.5, longitude: 73.8 },
    ]);
  });

  it('returns matching places', async () => {
    const res = await call('?q=%20Pune%20');
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
    expect(searchLocations).toHaveBeenCalledWith('Pune');
  });

  it.each(['', '?q=', '?q=a', `?q=${'x'.repeat(101)}`])('rejects %s with 400', async query => {
    expect((await call(query)).status).toBe(400);
  });

  it('returns 502 when the upstream fails', async () => {
    vi.mocked(searchLocations).mockRejectedValue(new Error('down'));
    expect((await call('?q=Pune')).status).toBe(502);
  });

  it('rate limits per IP', async () => {
    for (let i = 0; i < RATE_LIMITS.general.maxRequests; i++) await call('?q=Pune', '8.8.8.8');
    expect((await call('?q=Pune', '8.8.8.8')).status).toBe(429);
  });

  it('returns 405 for non-GET methods', async () => {
    const res = await POST();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('GET');
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});
