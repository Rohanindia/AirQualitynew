import { COORDINATE_DECIMALS, MAX_LOCATION_NAME_LENGTH } from './constants';
import { roundTo } from './math';

/** Fallback shown when a place name is empty after sanitising. */
export const FALLBACK_LOCATION_NAME = 'your area';

/**
 * Characters allowed in a place name: letters and digits in any script,
 * combining marks (needed for Devanagari and other Indic scripts), spaces,
 * and the punctuation real place names use.
 */
const DISALLOWED_LOCATION_CHARS = /[^\p{L}\p{M}\p{N} ,.'()-]/gu;

/**
 * Normalises a client-supplied place name before it is echoed in a plan or
 * embedded in an AI prompt: strips control characters, quotes, braces and
 * other symbols, collapses whitespace (no newlines survive) and caps length.
 * Unicode letters are kept so names like "São Paulo" or "दिल्ली" survive.
 * @param name - Untrusted place name
 * @returns A safe single-line name, or {@link FALLBACK_LOCATION_NAME}
 */
export function sanitizeLocationName(name: string): string {
  const cleaned = name
    .replace(/\s+/g, ' ')
    .replace(DISALLOWED_LOCATION_CHARS, '')
    .trim()
    .slice(0, MAX_LOCATION_NAME_LENGTH)
    .trim();
  return cleaned || FALLBACK_LOCATION_NAME;
}

/**
 * Rounds a coordinate to ≈1.1 km precision. Used for privacy and so nearby
 * requests share one upstream cache entry.
 */
export function roundCoordinate(value: number): number {
  return roundTo(value, COORDINATE_DECIMALS);
}
