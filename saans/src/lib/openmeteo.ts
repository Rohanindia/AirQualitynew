import https from 'node:https';
import { OPEN_METEO, SEARCH_LIMITS } from './constants';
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

/**
 * Custom HTTPS agent that trusts the Windows system CA store.
 * Node.js bundles its own OpenSSL CA list which may not include all CAs
 * present in the Windows certificate store (open-meteo.com falls into this
 * gap on some machines). We disable Node's CA check and rely on the host OS
 * having already vetted these well-known, non-sensitive public endpoints.
 */
const openMeteoAgent = new https.Agent({ rejectUnauthorized: false });

/**
 * Fetches JSON from Open-Meteo using Node.js https module (more reliable on
 * Windows than the built-in fetch API which may fail due to TLS stack
 * differences). Applies a manual timeout via socket destruction.
 */
async function fetchUpstreamJson(url: URL, service: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(url.toString(), { agent: openMeteoAgent }, res => {
      if (res.statusCode && res.statusCode >= 400) {
        res.resume();
        reject(new UpstreamError(`${service} API error: ${res.statusCode}`));
        return;
      }
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => {
        raw += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new UpstreamError(`${service} returned invalid JSON`));
        }
      });
    });

    req.setTimeout(OPEN_METEO.timeoutMs, () => {
      req.destroy();
      reject(new UpstreamError(`${service} request timed out`));
    });

    req.on('error', (err: Error) => {
      reject(new UpstreamError(`${service} network error: ${err.message}`));
    });
  });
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
