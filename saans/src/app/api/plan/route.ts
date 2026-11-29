/**
 * @file POST /api/plan — Personalised air-quality action plan.
 * AQI is always re-fetched server-side; the client's coordinates are the only
 * trusted inputs (validated against ±90/±180 bounds and a 4 KB body limit).
 * AI output is schema-validated before being returned. Falls back to the
 * deterministic rule engine on any AI failure.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { MAX_PLAN_BODY_BYTES } from '@/lib/constants';
import {
  enforceRateLimit,
  hasJsonContentType,
  isSameOrigin,
  jsonError,
  NO_STORE_HEADERS,
  readJsonBody,
} from '@/lib/http';
import { createPlan } from '@/lib/planService';
import { planRequestSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

/**
 * Rejects all non-POST methods with 405 Method Not Allowed.
 */
export function GET() {
  return jsonError('Method not allowed.', 405, { Allow: 'POST' });
}
export { GET as PUT, GET as PATCH, GET as DELETE };

/**
 * POST /api/plan
 * Builds a personalised plan (AI first, deterministic rules as fallback).
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError('Cross-origin requests are not allowed.', 403);
  if (!hasJsonContentType(request)) return jsonError('Content-Type must be application/json.', 415);

  const limited = enforceRateLimit(request, 'plan');
  if (limited) return limited;

  const body = await readJsonBody(request, MAX_PLAN_BODY_BYTES);
  if (!body.ok) return body.response;

  const parsed = planRequestSchema.safeParse(body.value);
  if (!parsed.success) return jsonError('Invalid request parameters.', 400);

  try {
    const plan = await createPlan(parsed.data);
    return NextResponse.json(plan, { headers: NO_STORE_HEADERS });
  } catch {
    return jsonError('Air quality data unavailable.', 502);
  }
}
