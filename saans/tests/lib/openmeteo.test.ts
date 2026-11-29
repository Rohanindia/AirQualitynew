import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAirQuality, searchLocations, UpstreamError } from '@/lib/openmeteo';
import { jsonResponse, makeAqiData } from '../helpers/fixtures';

const fetchMock = vi.fn<typeof fetch>();

describe('Open-Meteo client', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  describe('fetchAirQuality', () => {
    it('requests rounded coordinates with a timeout and caching', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ ...makeAqiData(120), extra: 'ignored' }));
      const data = await fetchAirQuality(28.61394, 77.20901);

      const [url, init] = fetchMock.mock.calls[0];
      const params = new URL(String(url)).searchParams;
      expect(params.get('latitude')).toBe('28.61');
      expect(params.get('longitude')).toBe('77.21');
      expect(params.get('forecast_days')).toBe('2');
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      expect(data.current.us_aqi).toBe(120);
      expect(data).not.toHaveProperty('extra');
    });

    it('throws UpstreamError on HTTP errors', async () => {
      fetchMock.mockResolvedValue(jsonResponse({}, 503));
      await expect(fetchAirQuality(0, 0)).rejects.toThrow(UpstreamError);
    });

    it('throws UpstreamError on malformed payloads', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ current: {} }));
      await expect(fetchAirQuality(0, 0)).rejects.toThrow('Invalid air quality response structure');
    });
  });

  describe('searchLocations', () => {
    it('returns validated results', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({
          results: [
            {
              id: 1,
              name: 'Pune',
              latitude: 18.5,
              longitude: 73.8,
              country: 'India',
              elevation: 560,
            },
          ],
        }),
      );
      const results = await searchLocations('Pune');
      expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get('name')).toBe('Pune');
      expect(results).toEqual([
        { id: 1, name: 'Pune', latitude: 18.5, longitude: 73.8, country: 'India' },
      ]);
    });

    it('returns an empty list when nothing matches', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ generationtime_ms: 0.2 }));
      expect(await searchLocations('zzzz')).toEqual([]);
    });

    it('throws on HTTP errors and malformed payloads', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}, 500));
      await expect(searchLocations('x')).rejects.toThrow('Geocoding API error: 500');
      fetchMock.mockResolvedValueOnce(jsonResponse({ results: [{ id: 'bad' }] }));
      await expect(searchLocations('x')).rejects.toThrow('Invalid geocoding response');
    });
  });
});
