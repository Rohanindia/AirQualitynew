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
