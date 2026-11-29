import { z } from 'zod';
import {
  ACTION_CATEGORIES,
  ACTION_COSTS,
  ACTION_EFFORTS,
  BUDGETS,
  COMMUTE_MODES,
  COOKING_FUELS,
  EMISSION_IMPACT_LEVELS,
  FORECAST_HOURS,
  HEATING_TYPES,
  HOME_TYPES,
  IMPACT_LEVELS,
  LANGUAGES,
  MAX_LOCATION_NAME_LENGTH,
  PROFILE_MODES,
  RISK_LEVELS,
  SEARCH_LIMITS,
} from './constants';
import { FALLBACK_LOCATION_NAME, sanitizeLocationName } from './sanitize';

/** Upper bound on hourly points accepted from upstream (one week). */
const MAX_HOURLY_POINTS = FORECAST_HOURS * 4;
/** Upper bound on actions per plan section (guards against runaway AI output). */
const MAX_ACTIONS_PER_SECTION = 12;

const LATITUDE_LIMIT = 90;
const LONGITUDE_LIMIT = 180;

const latitude = z.number().min(-LATITUDE_LIMIT).max(LATITUDE_LIMIT);
const longitude = z.number().min(-LONGITUDE_LIMIT).max(LONGITUDE_LIMIT);

/**
 * Query-string coordinate: must be present and numeric. A plain
 * `z.coerce.number()` would silently turn a missing parameter (`null`) into 0.
 */
const coordinateParam = (limit: number) =>
  z.string().trim().min(1).pipe(z.coerce.number<string>().min(-limit).max(limit));

// ─── Geocoding ──────────────────────────────────────────────────────────────

export const geocodeQuerySchema = z.object({
  q: z.string().trim().min(SEARCH_LIMITS.minQueryLength).max(SEARCH_LIMITS.maxQueryLength),
});

export const geocodeResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude,
  longitude,
  country: z.string().optional(),
  admin1: z.string().optional(),
});
export type GeocodeResult = z.infer<typeof geocodeResultSchema>;

/** Shape of the Open-Meteo geocoding response (extra fields are stripped). */
export const geocodeResponseSchema = z.object({
  results: z.array(geocodeResultSchema).max(SEARCH_LIMITS.maxResults).optional(),
});

// ─── Air quality ────────────────────────────────────────────────────────────

export const airQuerySchema = z.object({
  lat: coordinateParam(LATITUDE_LIMIT),
  lon: coordinateParam(LONGITUDE_LIMIT),
});

const nullableNumber = z.number().nullable();
const hourlySeries = z.array(nullableNumber).max(MAX_HOURLY_POINTS);

/** Validated subset of the Open-Meteo air-quality response. */
export const airQualityDataSchema = z.object({
  current: z.object({
    time: z.string(),
    us_aqi: nullableNumber,
    pm2_5: nullableNumber,
    pm10: nullableNumber,
    us_aqi_pm2_5: nullableNumber.optional(),
    us_aqi_pm10: nullableNumber.optional(),
    us_aqi_o3: nullableNumber.optional(),
    us_aqi_no2: nullableNumber.optional(),
    us_aqi_so2: nullableNumber.optional(),
    us_aqi_co: nullableNumber.optional(),
  }),
  hourly: z.object({
    time: z.array(z.string()).max(MAX_HOURLY_POINTS),
    us_aqi: hourlySeries,
    pm2_5: hourlySeries,
    pm10: hourlySeries,
  }),
  timezone: z.string().optional(),
});
export type AirQualityData = z.infer<typeof airQualityDataSchema>;

// ─── Household profile ──────────────────────────────────────────────────────

export const profileSchema = z
  .object({
    mode: z.enum(PROFILE_MODES).default('family'),
    childrenUnder12: z.coerce.number().int().min(0).max(20).default(0),
    seniors60Plus: z.coerce.number().int().min(0).max(20).default(0),
    hasSensitiveMember: z.boolean().default(false),
    commuteMode: z.enum(COMMUTE_MODES).default('bus'),
    commuteKm: z.coerce.number().min(0).max(200).default(0),
    commuteDaysPerWeek: z.coerce.number().int().min(0).max(7).default(5),
    homeType: z.enum(HOME_TYPES).default('apartment'),
    cookingFuel: z.enum(COOKING_FUELS).default('lpg-png'),
    winterHeating: z.enum(HEATING_TYPES).default('none'),
    hasAirPurifier: z.boolean().default(false),
    budget: z.enum(BUDGETS).default('free'),
    language: z.enum(LANGUAGES).default('en'),
  })
  .strict();
export type Profile = z.infer<typeof profileSchema>;

// ─── Plan ───────────────────────────────────────────────────────────────────

export const actionSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  why: z.string().max(600),
  impact: z.object({
    exposure: z.enum(IMPACT_LEVELS),
    emissions: z.enum(EMISSION_IMPACT_LEVELS),
    estimate: z.string().max(200),
  }),
  cost: z.enum(ACTION_COSTS),
  effort: z.enum(ACTION_EFFORTS),
  category: z.enum(ACTION_CATEGORIES),
});
export type Action = z.infer<typeof actionSchema>;

const actionList = z.array(actionSchema).max(MAX_ACTIONS_PER_SECTION);

export const planSchema = z.object({
  headline: z.string().min(1).max(200),
  riskLevel: z.enum(RISK_LEVELS),
  summary: z.string().max(1000),
  dailyRoutine: z.object({
    morning: actionList,
    commute: actionList,
    daytime: actionList,
    evening: actionList,
    night: actionList,
  }),
  indoorHacks: actionList,
  sustainableAlternatives: actionList,
  communityActions: actionList,
});
export type Plan = z.infer<typeof planSchema>;

// ─── API contracts ──────────────────────────────────────────────────────────

/** POST /api/plan body. The place name is sanitised during parsing. */
export const planRequestSchema = z
  .object({
    lat: latitude,
    lon: longitude,
    locationName: z
      .string()
      .max(MAX_LOCATION_NAME_LENGTH)
      .transform(sanitizeLocationName)
      .default(FALLBACK_LOCATION_NAME),
    profile: profileSchema,
  })
  .strict();
export type PlanRequest = z.input<typeof planRequestSchema>;

export const planResponseSchema = z.object({
  source: z.enum(['ai', 'rules']),
  plan: planSchema,
  aqi: airQualityDataSchema,
  note: z.string().optional(),
});
export type PlanResponse = z.infer<typeof planResponseSchema>;
export type PlanSource = PlanResponse['source'];
