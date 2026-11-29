import type { Profile } from './schemas';

/**
 * Form defaults and option labels for the household profile form.
 */

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

/** Initial form values (a typical urban commuter household). */
export const DEFAULT_PROFILE: Profile = {
  mode: 'family',
  childrenUnder12: 0,
  seniors60Plus: 0,
  hasSensitiveMember: false,
  commuteMode: 'bus',
  commuteKm: 10,
  commuteDaysPerWeek: 5,
  homeType: 'apartment',
  cookingFuel: 'lpg-png',
  winterHeating: 'none',
  hasAirPurifier: false,
  budget: 'free',
  language: 'en',
};

/** Numeric bounds mirrored from `profileSchema`. */
export const PROFILE_LIMITS = {
  people: { min: 0, max: 20 },
  commuteKm: { min: 0, max: 200, step: 0.5 },
  commuteDays: { min: 0, max: 7 },
} as const;

export const MODE_OPTIONS: SelectOption<Profile['mode']>[] = [
  { value: 'family', label: 'Family / Individual' },
  { value: 'community', label: 'Community / RWA' },
];

export const BUDGET_OPTIONS: SelectOption<Profile['budget']>[] = [
  { value: 'free', label: 'Free only (no purchases)' },
  { value: 'low', label: 'Low (under ₹2000)' },
  { value: 'flexible', label: 'Flexible' },
];

export const COMMUTE_OPTIONS: SelectOption<Profile['commuteMode']>[] = [
  { value: 'walk', label: 'Walk' },
  { value: 'cycle', label: 'Cycle / Bicycle' },
  { value: 'two-wheeler', label: 'Two-wheeler (scooter/motorcycle)' },
  { value: 'car', label: 'Car (petrol/diesel)' },
  { value: 'bus', label: 'Bus / Shared transport' },
  { value: 'metro', label: 'Metro / Rail' },
  { value: 'work-from-home', label: 'Work from home' },
];

export const HOME_OPTIONS: SelectOption<Profile['homeType']>[] = [
  { value: 'apartment', label: 'Apartment / Flat' },
  { value: 'house', label: 'Independent house / Villa' },
];

export const COOKING_OPTIONS: SelectOption<Profile['cookingFuel']>[] = [
  { value: 'lpg-png', label: 'LPG / PNG (gas stove)' },
  { value: 'induction-electric', label: 'Induction / Electric' },
  { value: 'wood-dung-coal', label: 'Wood / Dung / Coal (chulha)' },
];

export const HEATING_OPTIONS: SelectOption<Profile['winterHeating']>[] = [
  { value: 'none', label: 'None / blankets only' },
  { value: 'electric', label: 'Electric heater / heat pump' },
  { value: 'wood-coal', label: 'Wood / coal burning (angithi)' },
];

export const LANGUAGE_OPTIONS: SelectOption<Profile['language']>[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
];
