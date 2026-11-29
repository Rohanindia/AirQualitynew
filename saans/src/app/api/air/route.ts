/**
 * @file GET /api/air — Current AQI + 48-hour forecast for a coordinate.
 * All third-party data fetching is server-side; no secrets reach the browser.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { CDN_CACHE_HEADERS, enforceRateLimit, jsonError } from '@/lib/http';
import { fetchAirQuality } from '@/lib/openmeteo';
import { airQuerySchema } from '@/lib/schemas';

export const runtime = 'nodejs';

/**
 * Rejects all non-GET methods with 405 Method Not Allowed.
 * Next.js does this by default, but an explicit handler ensures the correct
 * `Allow` header and a machine-readable JSON body.
 */
export function POST() {
  return jsonError('Method not allowed.', 405, { Allow: 'GET' });
}
export { POST as PUT, POST as PATCH, POST as DELETE };

/**
 * GET /api/air?lat=..&lon=..
 * Returns current AQI and a 48-hour hourly forecast for a coordinate.
 */
export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, 'general');
  if (limited) return limited;

  const { searchParams } = request.nextUrl;
  const parsed = airQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
  });
  if (!parsed.success) return jsonError('Invalid lat/lon parameters.', 400);

  try {
    const data = await fetchAirQuality(parsed.data.lat, parsed.data.lon);
    return NextResponse.json(data, { headers: CDN_CACHE_HEADERS });
  } catch {
    return jsonError('Air quality service unavailable.', 502);
  }
}
