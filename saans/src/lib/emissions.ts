import { COMMUTE_MODES, EMISSION_FACTORS, WEEKS_PER_YEAR, type CommuteMode } from './constants';
import { roundTo } from './math';

/** A commute is a return trip: there and back again. */
const TRIPS_PER_COMMUTE_DAY = 2;

/** Result of {@link calculateCommuteSavings}. */
export interface CommuteSavings {
  weeklyKgCO2e: number;
  annualKgCO2e: number;
  currentFactor: number;
  newFactor: number;
}

/**
 * Weekly and annual CO₂e saved by switching commute mode.
 *
 * Formula: `savings = km × 2 (round trip) × days/week × (currentFactor − newFactor)`.
 * Switching to a higher-emission mode reports 0 rather than a negative saving.
 *
 * @param currentMode - Current commute mode
 * @param newMode - Proposed alternative
 * @param km - One-way distance in km
 * @param daysPerWeek - Commute days per week
 *
 * @remarks Emission factors are approximate averages (see constants).
 */
export function calculateCommuteSavings(
  currentMode: CommuteMode,
  newMode: CommuteMode,
  km: number,
  daysPerWeek: number,
): CommuteSavings {
  const currentFactor = EMISSION_FACTORS[currentMode];
  const newFactor = EMISSION_FACTORS[newMode];
  const weekly = km * TRIPS_PER_COMMUTE_DAY * daysPerWeek * (currentFactor - newFactor);
  const weeklyKgCO2e = Math.max(0, roundTo(weekly, 2));

  return {
    weeklyKgCO2e,
    annualKgCO2e: roundTo(weeklyKgCO2e * WEEKS_PER_YEAR, 2),
    currentFactor,
    newFactor,
  };
}

/**
 * Commute modes with lower emissions than `currentMode`, cleanest first.
 * Returns an empty list for zero-emission modes.
 */
export function getGreenerAlternatives(currentMode: CommuteMode): CommuteMode[] {
  const currentFactor = EMISSION_FACTORS[currentMode];
  return COMMUTE_MODES.filter(mode => EMISSION_FACTORS[mode] < currentFactor).sort(
    (a, b) => EMISSION_FACTORS[a] - EMISSION_FACTORS[b],
  );
}
