import type { Action, AirQualityData, Plan, PlanResponse, Profile } from '@/lib/schemas';

/** 48 hourly timestamps starting at midnight on 2026-01-01. */
export function makeHourlyTimes(hours = 48): string[] {
  return Array.from({ length: hours }, (_, i) => {
    const day = 1 + Math.floor(i / 24);
    const hour = String(i % 24).padStart(2, '0');
    return `2026-01-0${day}T${hour}:00`;
  });
}

/** Air quality fixture with a flat AQI / PM series. */
export function makeAqiData(
  aqi: number | null = 150,
  overrides: Partial<AirQualityData['current']> = {},
): AirQualityData {
  return {
    current: {
      time: '2026-01-01T13:15',
      us_aqi: aqi,
      pm2_5: 55.3,
      pm10: 90.1,
      us_aqi_pm2_5: aqi,
      us_aqi_pm10: 60,
      us_aqi_o3: 20,
      us_aqi_no2: 15,
      us_aqi_so2: 5,
      us_aqi_co: 3,
      ...overrides,
    },
    hourly: {
      time: makeHourlyTimes(),
      us_aqi: new Array(48).fill(aqi ?? 80),
      pm2_5: new Array(48).fill(55),
      pm10: new Array(48).fill(90),
    },
    timezone: 'Asia/Kolkata',
  };
}

export const baseProfile: Profile = {
  mode: 'family',
  childrenUnder12: 0,
  seniors60Plus: 0,
  hasSensitiveMember: false,
  commuteMode: 'car',
  commuteKm: 10,
  commuteDaysPerWeek: 5,
  homeType: 'apartment',
  cookingFuel: 'lpg-png',
  winterHeating: 'none',
  hasAirPurifier: false,
  budget: 'free',
  language: 'en',
};

export function makeAction(id: string, overrides: Partial<Action> = {}): Action {
  return {
    id,
    title: `Action ${id}`,
    why: `Because ${id} helps.`,
    impact: { exposure: 'high', emissions: 'low', estimate: `Estimate for ${id}` },
    cost: 'free',
    effort: 'easy',
    category: 'morning',
    ...overrides,
  };
}

export function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    headline: 'Protect your household today in Delhi',
    riskLevel: 'high',
    summary: 'Current AQI is 150. Minimize outdoor exposure.',
    dailyRoutine: {
      morning: [makeAction('m1')],
      commute: [makeAction('c1', { category: 'commute' })],
      daytime: [],
      evening: [
        makeAction('e1', {
          category: 'evening',
          impact: { exposure: 'medium', emissions: 'none', estimate: 'x' },
        }),
      ],
      night: [],
    },
    indoorHacks: [makeAction('h1', { category: 'indoor-hack', cost: 'low' })],
    sustainableAlternatives: [makeAction('s1', { category: 'sustainable-alternative' })],
    communityActions: [makeAction('k1', { category: 'community-action', effort: 'hard' })],
    ...overrides,
  };
}

export function makePlanResponse(overrides: Partial<PlanResponse> = {}): PlanResponse {
  return { source: 'rules', plan: makePlan(), aqi: makeAqiData(150), ...overrides };
}

/** Minimal `Response`-like object for mocking `fetch`. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
