import { NextResponse, type NextRequest } from 'next/server';
import { CDN_CACHE_HEADERS, enforceRateLimit, jsonError } from '@/lib/http';
import { fetchAirQuality } from '@/lib/openmeteo';
import { airQuerySchema } from '@/lib/schemas';

export const runtime = 'nodejs';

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
