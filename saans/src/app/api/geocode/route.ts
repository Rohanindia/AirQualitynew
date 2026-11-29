import { NextResponse, type NextRequest } from 'next/server';
import { CDN_CACHE_HEADERS, enforceRateLimit, jsonError } from '@/lib/http';
import { searchLocations } from '@/lib/openmeteo';
import { geocodeQuerySchema } from '@/lib/schemas';

export const runtime = 'nodejs';

/**
 * GET /api/geocode?q=..
 * Returns up to eight matching places for a search query.
 */
export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, 'general');
  if (limited) return limited;

  const parsed = geocodeQuerySchema.safeParse({ q: request.nextUrl.searchParams.get('q') });
  if (!parsed.success) return jsonError('Invalid query parameter.', 400);

  try {
    const results = await searchLocations(parsed.data.q);
    return NextResponse.json(results, { headers: CDN_CACHE_HEADERS });
  } catch {
    return jsonError('Geocoding service unavailable.', 502);
  }
}
