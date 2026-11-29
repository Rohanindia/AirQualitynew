/**
 * @file Browser-side API client for the app's own Next.js API routes.
 * All calls accept an AbortSignal so stale requests can be cancelled when the
 * user selects a new city or the component unmounts.
 */
import type { AirQualityData, GeocodeResult, PlanRequest, PlanResponse } from './schemas';

/**
 * Browser-side client for the app's own API routes. Every call accepts an
 * AbortSignal so stale requests can be cancelled.
 */

/** A coordinate pair chosen by the user. */
export interface Coordinates {
  lat: number;
  lon: number;
}

/** Error carrying a message that is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function errorMessageFrom(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    return typeof body.error === 'string' && body.error ? body.error : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Shared fetch wrapper. Throws {@link ApiError} on non-2xx responses.
 * @param input - URL string
 * @param init - RequestInit (method, headers, body, signal)
 * @param fallbackError - Message to surface when the error body is unreadable
 */
async function requestJson<T>(input: string, init: RequestInit, fallbackError: string): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) throw new ApiError(await errorMessageFrom(res, fallbackError), res.status);
  return (await res.json()) as T;
}

/** GET /api/geocode — place suggestions for a search query. */
export function searchPlaces(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({ q: query });
  return requestJson(`/api/geocode?${params}`, { signal }, 'Location search failed.');
}

/** GET /api/air — current AQI and 48-hour forecast for a coordinate. */
export function fetchAirQualityData(
  signal: AbortSignal,
  { lat, lon }: Coordinates,
): Promise<AirQualityData> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  return requestJson(`/api/air?${params}`, { signal }, 'Failed to load air quality data.');
}

/** POST /api/plan — personalised action plan. */
export function requestPlan(signal: AbortSignal, body: PlanRequest): Promise<PlanResponse> {
  return requestJson(
    '/api/plan',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    },
    'Could not generate plan. Please try again.',
  );
}

/**
 * User-facing message for any thrown value.
 */
export function toUserMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}
