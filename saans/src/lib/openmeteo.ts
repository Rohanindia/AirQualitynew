/**
 * @file Server-side client for Open-Meteo (geocoding and CAMS air quality).
 * All outbound requests use AbortController timeouts, one transient retry,
 * coordinate rounding for privacy/cache reuse, and Zod response validation.
 */
import { CACHE_POLICY, OPEN_METEO, SEARCH_LIMITS } from './constants';
import { isTimeoutOrAbort } from './errors';
import { roundCoordinate } from './sanitize';
import {
  airQualityDataSchema,
  geocodeResponseSchema,
  type AirQualityData,
  type GeocodeResult,
} from './schemas';

/** Raised when Open-Meteo is unreachable or returns unexpected data. */
export class UpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UpstreamError';
  }
}

const MAX_ATTEMPTS = 2;

/**
 * Performs a single fetch attempt with an AbortController timeout.
 */
async function attemptUpstreamFetch(url: URL, service: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPEN_METEO.timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      next: { revalidate: CACHE_POLICY.upstreamRevalidateSeconds },
    } as RequestInit);
  } catch (err) {
    throw new UpstreamError(
      isTimeoutOrAbort(err)
        ? `${service} request timed out`
        : `${service} network error: ${String(err)}`,
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches JSON from an Open-Meteo endpoint with timeout and one retry on
 * transient network, timeout, or 5xx errors.
 */
async function fetchUpstreamJson(url: URL, service: string): Promise<unknown> {
  let res!: Response;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      res = await attemptUpstreamFetch(url, service);
      if (res.ok || res.status < 500 || attempt === MAX_ATTEMPTS) {
        break;
      }
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) throw err;
    }
  }

  if (!res.ok) {
    throw new UpstreamError(`${service} API error: ${res.status}`);
  }

  try {
    return (await res.json()) as unknown;
  } catch {
    throw new UpstreamError(`${service} returned invalid JSON`);
  }
}

/**
 * Searches places by name using the Open-Meteo Geocoding API.
 * @param query - Validated search text
 * @returns Up to {@link SEARCH_LIMITS.maxResults} matching places
 * @throws {UpstreamError} when the service fails or returns invalid data
 */
export async function searchLocations(query: string): Promise<GeocodeResult[]> {
  const url = new URL(OPEN_METEO.geocodingUrl);
  url.searchParams.set('name', query);
  url.searchParams.set('count', String(SEARCH_LIMITS.maxResults));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const parsed = geocodeResponseSchema.safeParse(await fetchUpstreamJson(url, 'Geocoding'));
  if (!parsed.success) throw new UpstreamError('Invalid geocoding response');
  return parsed.data.results ?? [];
}

/**
 * Fetches current air quality and a 48-hour hourly forecast (CAMS model).
 * Coordinates are rounded to ≈1.1 km before the request.
 * @throws {UpstreamError} when the service fails or returns invalid data
 */
export async function fetchAirQuality(lat: number, lon: number): Promise<AirQualityData> {
  const url = new URL(OPEN_METEO.airQualityUrl);
  url.searchParams.set('latitude', roundCoordinate(lat).toString());
  url.searchParams.set('longitude', roundCoordinate(lon).toString());
  url.searchParams.set('current', OPEN_METEO.currentVariables.join(','));
  url.searchParams.set('hourly', OPEN_METEO.hourlyVariables.join(','));
  url.searchParams.set('forecast_days', String(OPEN_METEO.forecastDays));
  url.searchParams.set('timezone', 'auto');

  const parsed = airQualityDataSchema.safeParse(await fetchUpstreamJson(url, 'Air Quality'));
  if (!parsed.success) throw new UpstreamError('Invalid air quality response structure');
  return parsed.data;
}
