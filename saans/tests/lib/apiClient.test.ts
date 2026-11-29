import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  fetchAirQualityData,
  requestPlan,
  searchPlaces,
  toUserMessage,
} from '@/lib/apiClient';
import { baseProfile, jsonResponse, makeAqiData, makePlanResponse } from '../helpers/fixtures';

const fetchMock = vi.fn<typeof fetch>();
const signal = new AbortController().signal;

describe('apiClient', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('searches places with an encoded query', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await searchPlaces('São Paulo', signal);
    expect(fetchMock).toHaveBeenCalledWith('/api/geocode?q=S%C3%A3o+Paulo', { signal });
  });

  it('fetches air quality for coordinates', async () => {
    fetchMock.mockResolvedValue(jsonResponse(makeAqiData(90)));
    const data = await fetchAirQualityData(signal, { lat: 28.61, lon: 77.21 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/air?lat=28.61&lon=77.21');
    expect(data.current.us_aqi).toBe(90);
  });

  it('posts plan requests as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(makePlanResponse()));
    await requestPlan(signal, { lat: 1, lon: 2, locationName: 'X', profile: baseProfile });
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('surfaces the server error message', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Too many requests.' }, 429));
    await expect(fetchAirQualityData(signal, { lat: 0, lon: 0 })).rejects.toEqual(
      new ApiError('Too many requests.', 429),
    );
  });

  it('falls back when the error body is not usable', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>502</html>', { status: 502 }));
    await expect(searchPlaces('x')).rejects.toThrow('Location search failed.');
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: '' }, 500));
    await expect(searchPlaces('x')).rejects.toThrow('Location search failed.');
  });

  it('maps errors to user-facing messages', () => {
    expect(toUserMessage(new ApiError('Shown', 400), 'fallback')).toBe('Shown');
    expect(toUserMessage(new TypeError('Failed to fetch'), 'fallback')).toBe('fallback');
  });
});
