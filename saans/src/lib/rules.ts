import { ACTION_LIBRARY } from './actionLibrary';
import { getAqiCategory, getAqiCategoryIndex, resolveCurrentAqi } from './aqi';
import {
  COST_ORDER,
  type ActionCost,
  type CommuteMode,
  type RiskLevel,
  type RoutineSlot,
} from './constants';
import type { Action, AirQualityData, Plan, Profile } from './schemas';

/** AQI category indexes (see `AQI_CATEGORIES`). */
const GOOD_CATEGORY = 0;
const MODERATE_CATEGORY = 1;

/** Risk level per AQI category: [general household, vulnerable household]. */
const RISK_BY_CATEGORY: ReadonlyArray<readonly [RiskLevel, RiskLevel]> = [
  ['low', 'low'],
  ['low', 'moderate'],
  ['moderate', 'high'],
  ['high', 'very-high'],
  ['very-high', 'severe'],
  ['severe', 'severe'],
];

const HEADLINES: Readonly<Record<RiskLevel, string>> = {
  low: 'Air quality is good',
  moderate: 'Take basic precautions',
  high: 'Protect your household today',
  'very-high': 'High alert for your household',
  severe: 'Emergency: maximize protection',
};

const PRIVATE_VEHICLE_MODES: ReadonlySet<CommuteMode> = new Set(['car', 'two-wheeler']);
const ENCLOSED_VEHICLE_MODES: ReadonlySet<CommuteMode> = new Set(['car', 'bus', 'metro']);

/** Actions that only use a purifier the household may already own. */
const PURIFIER_USAGE_IDS: ReadonlySet<string> = new Set([
  'daytime-purifier',
  'night-purifier-bedroom',
]);

/** Masks are only suggested at Moderate AQI when someone vulnerable is home. */
const MASK_ACTION_IDS: ReadonlySet<string> = new Set(['morning-n95', 'commute-mask']);

/** Habits still worth showing when the air is Good. */
const GOOD_AIR_ESSENTIALS: ReadonlySet<string> = new Set([
  'morning-check-aqi',
  'daytime-cooking-exhaust',
  'hack-shoe-free',
]);

const LONG_TERM_CATEGORIES: ReadonlySet<Action['category']> = new Set([
  'sustainable-alternative',
  'community-action',
]);

/**
 * Per-action relevance rules. An action listed here is only included when its
 * predicate returns true for the household profile.
 */
const PROFILE_RULES: Readonly<Record<string, (profile: Profile) => boolean>> = {
  'morning-kids-indoor': p => p.childrenUnder12 > 0,
  'evening-limit-outdoor': p => p.childrenUnder12 > 0 || p.seniors60Plus > 0,
  'commute-windows-up': p => ENCLOSED_VEHICLE_MODES.has(p.commuteMode),
  'commute-public-transport': p => PRIVATE_VEHICLE_MODES.has(p.commuteMode),
  'alt-public-transport': p => PRIVATE_VEHICLE_MODES.has(p.commuteMode),
  'alt-electric-heating': p => p.winterHeating === 'wood-coal',
  'alt-induction-cooking': p => p.cookingFuel !== 'induction-electric',
  'hack-hepa-purifier': p => !p.hasAirPurifier,
};

function isVulnerableHousehold(profile: Profile): boolean {
  return profile.hasSensitiveMember || profile.childrenUnder12 > 0 || profile.seniors60Plus > 0;
}

/** Cost to this household: using a purifier you already own is free. */
function effectiveCost(action: Action, profile: Profile): ActionCost {
  return profile.hasAirPurifier && PURIFIER_USAGE_IDS.has(action.id) ? 'free' : action.cost;
}

function fitsHousehold(action: Action, profile: Profile): boolean {
  if (action.category === 'community-action' && profile.mode !== 'community') return false;
  if (action.category === 'commute' && profile.commuteMode === 'work-from-home') return false;
  if (profile.budget !== 'flexible' && effectiveCost(action, profile) === 'medium') return false;
  return PROFILE_RULES[action.id]?.(profile) ?? true;
}

function fitsAirQuality(action: Action, categoryIndex: number, vulnerable: boolean): boolean {
  if (categoryIndex === GOOD_CATEGORY) {
    return LONG_TERM_CATEGORIES.has(action.category) || GOOD_AIR_ESSENTIALS.has(action.id);
  }
  if (categoryIndex === MODERATE_CATEGORY && !vulnerable) {
    return !MASK_ACTION_IDS.has(action.id);
  }
  return true;
}

/**
 * Selects the actions relevant to the household and current AQI.
 * @param actions - Candidate actions (normally {@link ACTION_LIBRARY})
 * @param aqi - Current US AQI
 * @param profile - Household profile
 */
export function selectActions(actions: readonly Action[], aqi: number, profile: Profile): Action[] {
  const categoryIndex = getAqiCategoryIndex(aqi);
  const vulnerable = isVulnerableHousehold(profile);
  return actions
    .filter(action => fitsHousehold(action, profile))
    .filter(action => fitsAirQuality(action, categoryIndex, vulnerable))
    .map(action => ({ ...action, cost: effectiveCost(action, profile) }));
}

/**
 * Risk level for the household: vulnerable members raise it one step.
 */
export function getRiskLevel(aqi: number, profile: Profile): RiskLevel {
  const [general, vulnerable] = RISK_BY_CATEGORY[getAqiCategoryIndex(aqi)];
  return isVulnerableHousehold(profile) ? vulnerable : general;
}

function describeVulnerableGroups(profile: Profile): string[] {
  const groups: string[] = [];
  if (profile.childrenUnder12 > 0) groups.push('children');
  if (profile.seniors60Plus > 0) groups.push('seniors');
  if (profile.hasSensitiveMember) groups.push('sensitive members');
  return groups;
}

function buildSummary(
  aqi: number,
  pm25: number | null,
  riskLevel: RiskLevel,
  profile: Profile,
): string {
  const parts = [`Current AQI is ${aqi} (${getAqiCategory(aqi).label}).`];
  if (pm25 != null) parts.push(`PM2.5 is ${pm25} µg/m³.`);

  if (riskLevel === 'low') {
    parts.push('Conditions are favorable. Focus on sustainable habits.');
  } else if (riskLevel === 'moderate') {
    parts.push('Take basic precautions, especially for sensitive members.');
  } else {
    const groups = describeVulnerableGroups(profile);
    if (groups.length > 0) parts.push(`Extra care needed for ${groups.join(', ')}.`);
    parts.push('Minimize outdoor exposure and follow the actions below.');
  }
  return parts.join(' ');
}

function byCost(a: Action, b: Action): number {
  return COST_ORDER[a.cost] - COST_ORDER[b.cost];
}

function inCategory(actions: readonly Action[], category: Action['category']): Action[] {
  return actions.filter(action => action.category === category);
}

/**
 * Generates a deterministic, rule-based plan from the curated action library.
 * Used whenever AI generation is unavailable, slow or returns invalid output.
 *
 * @param aqiData - Current air quality data
 * @param profile - Household profile
 * @param locationName - Sanitised place name
 * @returns A complete plan matching `planSchema`
 */
export function generateRuleBasedPlan(
  aqiData: AirQualityData,
  profile: Profile,
  locationName: string,
): Plan {
  const aqi = resolveCurrentAqi(aqiData);
  const riskLevel = getRiskLevel(aqi, profile);
  const selected = selectActions(ACTION_LIBRARY, aqi, profile);
  const routine = (slot: RoutineSlot) => inCategory(selected, slot);

  return {
    headline: `${HEADLINES[riskLevel]} in ${locationName}`,
    riskLevel,
    summary: buildSummary(aqi, aqiData.current.pm2_5, riskLevel, profile),
    dailyRoutine: {
      morning: routine('morning'),
      commute: routine('commute'),
      daytime: routine('daytime'),
      evening: routine('evening'),
      night: routine('night'),
    },
    indoorHacks: inCategory(selected, 'indoor-hack').sort(byCost),
    sustainableAlternatives: inCategory(selected, 'sustainable-alternative'),
    communityActions: inCategory(selected, 'community-action'),
  };
}
