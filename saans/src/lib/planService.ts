import { generateAiPlan } from './llm';
import { fetchAirQuality } from './openmeteo';
import { generateRuleBasedPlan } from './rules';
import type { PlanResponse, Profile } from './schemas';

/** Shown when a Hindi plan was requested but only the English rules engine was available. */
export const HINDI_FALLBACK_NOTE = 'AI generation unavailable; showing English rule-based plan.';

/** Validated, sanitised input for {@link createPlan}. */
export interface PlanInput {
  lat: number;
  lon: number;
  locationName: string;
  profile: Profile;
}

/**
 * Builds a personalised plan. AQI is always re-fetched on the server so
 * client-supplied values are never trusted. Tries the AI first and falls
 * back to the deterministic rule engine.
 *
 * @throws {UpstreamError} when air quality data cannot be fetched
 */
export async function createPlan({
  lat,
  lon,
  locationName,
  profile,
}: PlanInput): Promise<PlanResponse> {
  const aqi = await fetchAirQuality(lat, lon);

  const aiPlan = await generateAiPlan(aqi, profile, locationName);
  if (aiPlan) return { source: 'ai', plan: aiPlan, aqi };

  return {
    source: 'rules',
    plan: generateRuleBasedPlan(aqi, profile, locationName),
    aqi,
    ...(profile.language === 'hi' ? { note: HINDI_FALLBACK_NOTE } : {}),
  };
}
