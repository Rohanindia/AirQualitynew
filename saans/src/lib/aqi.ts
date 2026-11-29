/**
 * @file Pure AQI helpers: category lookup, health advisories, daytime
 * best/worst outdoor window search, time formatting, and dominant pollutant.
 */
import {
  AQI_CATEGORIES,
  DAYTIME_WINDOW,
  HOURS_PER_DAY,
  POLLUTANT_LABELS,
  type AqiCategory,
  type AqiCategoryLabel,
  type PollutantKey,
} from './constants';
import { meanOf } from './math';
import type { AirQualityData } from './schemas';

/** Length of an ISO-8601 date-hour prefix (`YYYY-MM-DDTHH`). */
const ISO_HOUR_PREFIX_LENGTH = 13;

/** A contiguous block of hours in the hourly forecast series. */
export interface AqiWindow {
  /** Index of the first hour in the hourly series (0 = midnight of day one). */
  startIndex: number;
  /** Hour of day (0–23) at which the window starts. */
  startHour: number;
  /** 0 for today, 1 for tomorrow. */
  dayOffset: number;
  /** Rounded mean AQI across the window. */
  avgAqi: number;
}

/** Restricts the window search to part of the hourly series. */
export interface WindowSearchOptions {
  /** First series index that may start a window (default 0). */
  fromIndex?: number;
  /** How many hours from `fromIndex` to search (default 24). */
  horizonHours?: number;
}

type WindowPreference = 'cleanest' | 'dirtiest';

const LAST_CATEGORY = AQI_CATEGORIES[AQI_CATEGORIES.length - 1];

/**
 * Returns the US AQI category for a value. Values are rounded and negative
 * numbers clamp to "Good"; anything above the scale is "Hazardous".
 * @param aqi - US AQI value (0–500+)
 */
export function getAqiCategory(aqi: number): AqiCategory {
  const rounded = Math.max(0, Math.round(aqi));
  return AQI_CATEGORIES.find(c => rounded >= c.min && rounded <= c.max) ?? LAST_CATEGORY;
}

/**
 * Index of a category on the AQI scale (0 = Good … 5 = Hazardous).
 */
export function getAqiCategoryIndex(aqi: number): number {
  return AQI_CATEGORIES.indexOf(getAqiCategory(aqi));
}

/** Advisory shown to the general public for each category. */
const GENERAL_ADVISORIES: Readonly<Record<AqiCategoryLabel, string>> = {
  Good: 'Air quality is good. A great time to open windows and exercise outdoors.',
  Moderate: 'Air quality is acceptable for most people. Enjoy your day.',
  'Unhealthy for Sensitive Groups':
    'Consider reducing prolonged outdoor exertion. Sensitive groups should stay indoors.',
  Unhealthy:
    'Everyone should reduce outdoor exertion. Use an N95 mask if going outside. Keep windows closed.',
  'Very Unhealthy':
    'Avoid outdoor activity. Run air purifiers indoors. Use a well-fitted N95 mask if you must go outside.',
  Hazardous:
    'Emergency conditions. Stay indoors with air purifier running. Seal windows. Only go outside with N95 if absolutely necessary.',
};

/** Stricter wording for households with a sensitive member, where it differs. */
const SENSITIVE_ADVISORIES: Readonly<Partial<Record<AqiCategoryLabel, string>>> = {
  Moderate:
    'Air quality is acceptable. Sensitive individuals should consider reducing prolonged outdoor exertion.',
  'Unhealthy for Sensitive Groups':
    'Sensitive groups should avoid prolonged outdoor exertion. Keep windows closed.',
};

/**
 * Returns a one-line advisory for the current AQI level.
 * @param aqi - Current US AQI
 * @param hasSensitive - Whether the household includes a sensitive member
 */
export function getAdvisory(aqi: number, hasSensitive: boolean): string {
  const { label } = getAqiCategory(aqi);
  const sensitiveAdvice = hasSensitive ? SENSITIVE_ADVISORIES[label] : undefined;
  return sensitiveAdvice ?? GENERAL_ADVISORIES[label];
}

function isDaytimeStart(index: number): boolean {
  const hour = index % HOURS_PER_DAY;
  return hour >= DAYTIME_WINDOW.firstStartHour && hour <= DAYTIME_WINDOW.lastStartHour;
}

function windowMean(hourly: ReadonlyArray<number | null>, start: number): number | null {
  const slice = hourly.slice(start, start + DAYTIME_WINDOW.lengthHours);
  if (slice.length < DAYTIME_WINDOW.lengthHours || slice.some(v => v == null)) return null;
  return meanOf(slice);
}

function findWindow(
  hourly: ReadonlyArray<number | null>,
  preference: WindowPreference,
  { fromIndex = 0, horizonHours = HOURS_PER_DAY }: WindowSearchOptions,
): AqiWindow | null {
  let best: { index: number; mean: number } | null = null;
  const lastIndex = Math.min(hourly.length, fromIndex + horizonHours);

  for (let index = Math.max(0, fromIndex); index < lastIndex; index++) {
    if (!isDaytimeStart(index)) continue;
    const mean = windowMean(hourly, index);
    if (mean == null) continue;
    const isBetter =
      best == null || (preference === 'cleanest' ? mean < best.mean : mean > best.mean);
    if (isBetter) best = { index, mean };
  }

  if (best == null) return null;
  return {
    startIndex: best.index,
    startHour: best.index % HOURS_PER_DAY,
    dayOffset: Math.floor(best.index / HOURS_PER_DAY),
    avgAqi: Math.round(best.mean),
  };
}

/**
 * Finds the cleanest two-hour daytime window (starting 06:00–18:00).
 * @param hourly - Hourly values (index 0 = midnight of day one)
 * @param options - Optional search range; defaults to the first 24 hours
 * @returns The window, or `null` when no complete window has data
 */
export function findBestWindow(
  hourly: ReadonlyArray<number | null>,
  options: WindowSearchOptions = {},
): AqiWindow | null {
  return findWindow(hourly, 'cleanest', options);
}

/**
 * Finds the most polluted two-hour daytime window (starting 06:00–18:00).
 * @see findBestWindow for parameters
 */
export function findWorstWindow(
  hourly: ReadonlyArray<number | null>,
  options: WindowSearchOptions = {},
): AqiWindow | null {
  return findWindow(hourly, 'dirtiest', options);
}

/**
 * Locates the hourly-series index for the hour containing `currentTime`.
 * Open-Meteo returns local ISO strings such as `2026-01-01T13:15` (current)
 * and `2026-01-01T13:00` (hourly), so matching on the hour prefix is exact.
 * @returns The index, or 0 when the hour is not in the series
 */
export function findCurrentHourIndex(hourlyTimes: readonly string[], currentTime: string): number {
  const hourPrefix = currentTime.slice(0, ISO_HOUR_PREFIX_LENGTH);
  const index = hourlyTimes.findIndex(t => t.startsWith(hourPrefix));
  return Math.max(0, index);
}

/**
 * Current AQI, falling back to this hour's forecast value when the "current"
 * reading is missing, and to 0 when neither exists.
 */
export function resolveCurrentAqi(data: AirQualityData): number {
  if (data.current.us_aqi != null) return data.current.us_aqi;
  const index = findCurrentHourIndex(data.hourly.time, data.current.time);
  return data.hourly.us_aqi[index] ?? 0;
}

/**
 * Formats an hour (any non-negative integer; wraps every 24h) as "6 AM".
 */
export function formatHour(hour: number): string {
  const hourOfDay = hour % HOURS_PER_DAY;
  const suffix = hourOfDay < 12 ? 'AM' : 'PM';
  const displayHour = hourOfDay % 12 === 0 ? 12 : hourOfDay % 12;
  return `${displayHour} ${suffix}`;
}

/**
 * Returns "Today" or "Tomorrow" for a day offset.
 */
export function formatDayLabel(dayOffset: number): string {
  return dayOffset === 0 ? 'Today' : 'Tomorrow';
}

/**
 * Human-readable label for a window, e.g. "Tomorrow, 7 AM – 9 AM".
 */
export function formatWindowLabel(window: AqiWindow): string {
  const end = window.startHour + DAYTIME_WINDOW.lengthHours;
  return `${formatDayLabel(window.dayOffset)}, ${formatHour(window.startHour)} – ${formatHour(end)}`;
}

/**
 * Determines the dominant pollutant from Open-Meteo sub-index values.
 * Unknown keys are ignored; falls back to PM2.5 when nothing is available.
 */
export function getDominantPollutant(
  subIndices: Partial<Record<PollutantKey, number | null | undefined>>,
): string {
  let dominant: PollutantKey = 'us_aqi_pm2_5';
  let highest = -1;
  for (const key of Object.keys(POLLUTANT_LABELS) as PollutantKey[]) {
    const value = subIndices[key];
    if (value != null && value > highest) {
      highest = value;
      dominant = key;
    }
  }
  return POLLUTANT_LABELS[dominant];
}
