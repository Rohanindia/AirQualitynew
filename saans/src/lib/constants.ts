/**
 * Centralised constants for the Saans air quality assistant.
 *
 * Every numeric factor here is an approximate, documented assumption (see the
 * "Impact models" section of the README). Keeping them in one module avoids
 * magic numbers scattered across components and makes the models auditable.
 */

// ─── Enumerations shared by schemas, UI and rules ──────────────────────────

export const PROFILE_MODES = ['family', 'community'] as const;
export const COMMUTE_MODES = [
  'walk',
  'cycle',
  'two-wheeler',
  'car',
  'bus',
  'metro',
  'work-from-home',
] as const;
export const HOME_TYPES = ['apartment', 'house'] as const;
export const COOKING_FUELS = ['lpg-png', 'induction-electric', 'wood-dung-coal'] as const;
export const HEATING_TYPES = ['none', 'electric', 'wood-coal'] as const;
export const BUDGETS = ['free', 'low', 'flexible'] as const;
export const LANGUAGES = ['en', 'hi'] as const;

export const RISK_LEVELS = ['low', 'moderate', 'high', 'very-high', 'severe'] as const;
export const IMPACT_LEVELS = ['high', 'medium', 'low'] as const;
export const EMISSION_IMPACT_LEVELS = ['high', 'medium', 'low', 'none'] as const;
export const ACTION_COSTS = ['free', 'low', 'medium'] as const;
export const ACTION_EFFORTS = ['easy', 'moderate', 'hard'] as const;
export const ROUTINE_SLOTS = ['morning', 'commute', 'daytime', 'evening', 'night'] as const;
export const ACTION_CATEGORIES = [
  ...ROUTINE_SLOTS,
  'indoor-hack',
  'sustainable-alternative',
  'community-action',
] as const;

export type CommuteMode = (typeof COMMUTE_MODES)[number];
export type RiskLevel = (typeof RISK_LEVELS)[number];
export type RoutineSlot = (typeof ROUTINE_SLOTS)[number];
export type ActionCost = (typeof ACTION_COSTS)[number];

// ─── AQI scale ──────────────────────────────────────────────────────────────

/**
 * US AQI categories. `color` is the badge/background colour and `textColor`
 * is the foreground used on top of it; every pair meets WCAG AA (≥ 4.5:1).
 * `iconPath` is a distinct 24×24 SVG shape per category so meaning is never
 * conveyed by colour alone.
 */
export const AQI_CATEGORIES = [
  {
    min: 0,
    max: 50,
    label: 'Good',
    color: '#22c55e',
    textColor: '#000000',
    description: 'Air quality is satisfactory.',
    iconPath:
      'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15l-5-5 1.41-1.41L11 14.17l7.59-7.59L20 8l-9 9z',
  },
  {
    min: 51,
    max: 100,
    label: 'Moderate',
    color: '#eab308',
    textColor: '#000000',
    description: 'Acceptable; moderate health concern for sensitive people.',
    iconPath: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  },
  {
    min: 101,
    max: 150,
    label: 'Unhealthy for Sensitive Groups',
    color: '#f97316',
    textColor: '#000000',
    description: 'Sensitive groups may experience health effects.',
    iconPath: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  },
  {
    min: 151,
    max: 200,
    label: 'Unhealthy',
    color: '#ef4444',
    textColor: '#000000',
    description: 'Everyone may begin to experience health effects.',
    iconPath:
      'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  },
  {
    min: 201,
    max: 300,
    label: 'Very Unhealthy',
    color: '#7c3aed',
    textColor: '#ffffff',
    description: 'Health alert: everyone may experience serious effects.',
    iconPath: 'M12 2L1 21h22L12 2zm0 3.5L19.5 19h-15L12 5.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z',
  },
  {
    min: 301,
    max: 500,
    label: 'Hazardous',
    color: '#991b1b',
    textColor: '#ffffff',
    description: 'Emergency conditions. Entire population affected.',
    iconPath:
      'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z',
  },
] as const;

export type AqiCategory = (typeof AQI_CATEGORIES)[number];
export type AqiCategoryLabel = AqiCategory['label'];

/** Human-readable names for Open-Meteo pollutant sub-index keys. */
export const POLLUTANT_LABELS = {
  us_aqi_pm2_5: 'PM2.5',
  us_aqi_pm10: 'PM10',
  us_aqi_o3: 'Ozone (O₃)',
  us_aqi_no2: 'NO₂',
  us_aqi_so2: 'SO₂',
  us_aqi_co: 'CO',
} as const;

export type PollutantKey = keyof typeof POLLUTANT_LABELS;

// ─── Time handling ──────────────────────────────────────────────────────────

export const HOURS_PER_DAY = 24;

/** Number of hourly forecast points requested and displayed (2 days). */
export const FORECAST_HOURS = 48;

/**
 * Daytime window search used for "best / worst time to be outdoors".
 * Windows may start between 06:00 and 18:00 and last two hours.
 */
export const DAYTIME_WINDOW = {
  firstStartHour: 6,
  lastStartHour: 18,
  lengthHours: 2,
} as const;

// ─── Location search ────────────────────────────────────────────────────────

export const SEARCH_LIMITS = {
  minQueryLength: 2,
  maxQueryLength: 100,
  maxResults: 8,
} as const;

/** Decimal places kept for coordinates (≈1.1 km) — privacy and cache reuse. */
export const COORDINATE_DECIMALS = 2;

/** Maximum characters of a place name accepted from clients. */
export const MAX_LOCATION_NAME_LENGTH = 100;

/** Quick-pick city chips for cities with severe winter smog. */
export const QUICK_CITIES = [
  { name: 'Delhi', lat: 28.61, lon: 77.21 },
  { name: 'Lucknow', lat: 26.85, lon: 80.95 },
  { name: 'Kanpur', lat: 26.45, lon: 80.35 },
  { name: 'Patna', lat: 25.6, lon: 85.1 },
  { name: 'Lahore', lat: 31.55, lon: 74.35 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36 },
] as const;

// ─── UI timings ─────────────────────────────────────────────────────────────

export const UI_TIMINGS = {
  /** Delay before a typed search query is sent to the geocoder. */
  searchDebounceMs: 350,
  /** How long transient confirmations ("Copied", "Cleared") stay visible. */
  feedbackResetMs: 2000,
  /** Maximum wait for the browser geolocation API. */
  geolocationTimeoutMs: 10_000,
} as const;

// ─── Exposure model ─────────────────────────────────────────────────────────

/**
 * Microenvironment PM2.5 penetration factors (fraction of outdoor PM2.5).
 * Illustrative values; indoor factor assumes natural ventilation typical of
 * South Asian homes in winter.
 */
export const MICROENVIRONMENT_FACTORS = {
  outdoors: 1.0,
  indoorsNaturalVentilation: 0.6,
  indoorsWithPurifier: 0.25,
  outdoorsWithN95: 0.3,
} as const;

/** Default daily time budget in hours for a typical urban adult on a workday. */
export const DEFAULT_TIME_BUDGET = {
  sleepIndoors: 8,
  otherIndoors: 12,
  commute: 2,
  outdoors: 2,
} as const;

export type TimeBudget = { [K in keyof typeof DEFAULT_TIME_BUDGET]: number };

/** Hours of the day (index into the hourly series) sampled for each activity. */
export const EXPOSURE_SCHEDULE = {
  sleep: { startHour: 22, hours: 8 },
  otherIndoors: { startHour: 8, hours: 10 },
  morningCommuteHour: 8,
  eveningCommuteHour: 18,
  outdoors: { startHour: 10, hours: 2 },
} as const;

// ─── Emissions model ────────────────────────────────────────────────────────

/**
 * Approximate CO₂e emission factors in kg per passenger-km. General-purpose
 * illustrative averages; real values vary with vehicle age, fuel, occupancy
 * and traffic.
 */
export const EMISSION_FACTORS: Readonly<Record<CommuteMode, number>> = {
  car: 0.17,
  'two-wheeler': 0.06,
  bus: 0.08,
  metro: 0.03,
  walk: 0,
  cycle: 0,
  'work-from-home': 0,
};

export const WEEKS_PER_YEAR = 52;

/** Display labels for commute modes. */
export const COMMUTE_LABELS: Readonly<Record<CommuteMode, string>> = {
  walk: 'Walking',
  cycle: 'Cycling',
  'two-wheeler': 'Two-wheeler',
  car: 'Car (petrol/diesel)',
  bus: 'Bus',
  metro: 'Metro/Rail',
  'work-from-home': 'Work from home',
};

// ─── Plan presentation ──────────────────────────────────────────────────────

/** Labels and decorative emoji for each daily-routine slot. */
export const ROUTINE_SECTIONS: ReadonlyArray<{ slot: RoutineSlot; label: string; emoji: string }> =
  [
    { slot: 'morning', label: 'Morning', emoji: '🌅' },
    { slot: 'commute', label: 'Commute', emoji: '🚌' },
    { slot: 'daytime', label: 'Daytime', emoji: '☀️' },
    { slot: 'evening', label: 'Evening', emoji: '🌇' },
    { slot: 'night', label: 'Night', emoji: '🌙' },
  ];

/** Sort order used to list actions from cheapest to most expensive. */
export const COST_ORDER: Readonly<Record<ActionCost, number>> = { free: 0, low: 1, medium: 2 };

// ─── Server-side limits and upstream services ──────────────────────────────

/** Sliding-window rate limits per client IP. */
export const RATE_LIMITS = {
  plan: { windowMs: 60_000, maxRequests: 10 },
  general: { windowMs: 60_000, maxRequests: 60 },
} as const;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

/** Upper bound on tracked clients so the in-memory limiter cannot grow forever. */
export const RATE_LIMIT_MAX_TRACKED_CLIENTS = 5_000;

/** Largest accepted JSON body for POST /api/plan, in bytes. */
export const MAX_PLAN_BODY_BYTES = 4_096;

/** Shared caching policy for upstream data (Open-Meteo updates hourly). */
export const CACHE_POLICY = {
  upstreamRevalidateSeconds: 600,
  cdnCacheControl: 'public, s-maxage=600, stale-while-revalidate=1200',
} as const;

/** Open-Meteo API endpoints (free, no key required). */
export const OPEN_METEO = {
  geocodingUrl: 'https://geocoding-api.open-meteo.com/v1/search',
  airQualityUrl: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  timeoutMs: 8_000,
  currentVariables: [
    'us_aqi',
    'pm2_5',
    'pm10',
    'us_aqi_pm2_5',
    'us_aqi_pm10',
    'us_aqi_o3',
    'us_aqi_no2',
    'us_aqi_so2',
    'us_aqi_co',
  ],
  hourlyVariables: ['us_aqi', 'pm2_5', 'pm10'],
  forecastDays: FORECAST_HOURS / HOURS_PER_DAY,
} as const;

/** Groq (OpenAI-compatible) chat-completions configuration. */
export const GROQ_CONFIG = {
  url: 'https://api.groq.com/openai/v1/chat/completions',
  defaultModel: 'qwen/qwen3.8-27b',
  temperature: 0.4,
  timeoutMs: 15_000,
  maxTokens: 4000,
} as const;
