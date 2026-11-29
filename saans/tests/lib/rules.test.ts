import { describe, expect, it } from 'vitest';
import { ACTION_LIBRARY } from '@/lib/actionLibrary';
import { generateRuleBasedPlan, getRiskLevel, selectActions } from '@/lib/rules';
import { actionSchema, planSchema, type Action, type Plan, type Profile } from '@/lib/schemas';
import { baseProfile, makeAqiData } from '../helpers/fixtures';

const plan = (aqi: number, profile: Partial<Profile> = {}) =>
  generateRuleBasedPlan(makeAqiData(aqi), { ...baseProfile, ...profile }, 'Delhi');

const ids = (actions: readonly Action[]) => actions.map(a => a.id);

function allActions(p: Plan): Action[] {
  return [
    ...Object.values(p.dailyRoutine).flat(),
    ...p.indoorHacks,
    ...p.sustainableAlternatives,
    ...p.communityActions,
  ];
}

describe('action library', () => {
  it('has unique IDs and valid actions', () => {
    expect(new Set(ids(ACTION_LIBRARY)).size).toBe(ACTION_LIBRARY.length);
    expect(ACTION_LIBRARY.every(action => actionSchema.safeParse(action).success)).toBe(true);
  });
});

describe('generateRuleBasedPlan', () => {
  it('returns a schema-valid plan', () => {
    const result = plan(180);
    expect(planSchema.safeParse(result).success).toBe(true);
    expect(result.headline).toBe('Protect your household today in Delhi');
  });

  it('uses the forecast when the current AQI is missing', () => {
    const data = makeAqiData(null);
    data.hourly.us_aqi.fill(250);
    const result = generateRuleBasedPlan(data, baseProfile, 'Delhi');
    expect(result.summary).toContain('Current AQI is 250');
  });

  it('omits PM2.5 from the summary when unavailable', () => {
    const data = makeAqiData(180, { pm2_5: null });
    expect(generateRuleBasedPlan(data, baseProfile, 'Delhi').summary).not.toContain('PM2.5');
  });

  it('names vulnerable groups at high risk', () => {
    const result = plan(180, { childrenUnder12: 1, seniors60Plus: 1, hasSensitiveMember: true });
    expect(result.summary).toContain('children, seniors, sensitive members');
  });

  it('gives a generic high-risk summary for other households', () => {
    expect(plan(180).summary).toContain('Minimize outdoor exposure');
    expect(plan(180).summary).not.toContain('Extra care');
  });

  it('gives low and moderate summaries', () => {
    expect(plan(30).summary).toContain('favorable');
    expect(plan(120).summary).toContain('basic precautions');
  });

  it('sorts indoor hacks from free to medium cost', () => {
    const costs = plan(200, { budget: 'flexible' }).indoorHacks.map(a => a.cost);
    expect(costs).toEqual(
      [...costs].sort(
        (a, b) => ['free', 'low', 'medium'].indexOf(a) - ['free', 'low', 'medium'].indexOf(b),
      ),
    );
    expect(costs).toContain('medium');
  });
});

describe('getRiskLevel', () => {
  it.each([
    [30, false, 'low'],
    [80, false, 'low'],
    [80, true, 'moderate'],
    [120, false, 'moderate'],
    [120, true, 'high'],
    [180, false, 'high'],
    [180, true, 'very-high'],
    [250, false, 'very-high'],
    [250, true, 'severe'],
    [400, false, 'severe'],
  ])('AQI %s (vulnerable: %s) → %s', (aqi, vulnerable, expected) => {
    expect(getRiskLevel(aqi, { ...baseProfile, hasSensitiveMember: vulnerable })).toBe(expected);
  });

  it('treats children and seniors as vulnerable', () => {
    expect(getRiskLevel(120, { ...baseProfile, childrenUnder12: 1 })).toBe('high');
    expect(getRiskLevel(120, { ...baseProfile, seniors60Plus: 1 })).toBe('high');
  });
});

describe('selectActions — household fit', () => {
  const select = (aqi: number, profile: Partial<Profile>) =>
    ids(selectActions(ACTION_LIBRARY, aqi, { ...baseProfile, ...profile }));

  it('shows community actions only in community mode', () => {
    expect(plan(180, { mode: 'community' }).communityActions.length).toBeGreaterThan(0);
    expect(plan(180).communityActions).toHaveLength(0);
  });

  it('hides medium-cost purchases on free and low budgets', () => {
    expect(allActions(plan(200, { budget: 'free' })).some(a => a.cost === 'medium')).toBe(false);
    expect(allActions(plan(200, { budget: 'low' })).some(a => a.cost === 'medium')).toBe(false);
  });

  it('treats using an owned purifier as free', () => {
    const owned = selectActions(ACTION_LIBRARY, 200, { ...baseProfile, hasAirPurifier: true });
    const night = owned.find(a => a.id === 'night-purifier-bedroom');
    expect(night?.cost).toBe('free');
    expect(ids(owned)).not.toContain('hack-hepa-purifier');
  });

  it('includes child-specific actions only with children', () => {
    expect(select(180, { childrenUnder12: 2 })).toEqual(
      expect.arrayContaining(['morning-kids-indoor', 'evening-limit-outdoor']),
    );
    expect(select(180, {})).not.toContain('morning-kids-indoor');
    expect(select(180, { seniors60Plus: 1 })).toContain('evening-limit-outdoor');
  });

  it('drops commute actions for people who work from home', () => {
    expect(plan(200, { commuteMode: 'work-from-home' }).dailyRoutine.commute).toHaveLength(0);
  });

  it('suggests public transport only to private-vehicle commuters', () => {
    expect(select(200, { commuteMode: 'car' })).toContain('alt-public-transport');
    expect(select(200, { commuteMode: 'two-wheeler' })).toContain('commute-public-transport');
    expect(select(200, { commuteMode: 'bus' })).not.toContain('alt-public-transport');
  });

  it('suggests closed windows only in enclosed vehicles', () => {
    expect(select(200, { commuteMode: 'bus' })).toContain('commute-windows-up');
    expect(select(200, { commuteMode: 'cycle' })).not.toContain('commute-windows-up');
  });

  it('suggests cleaner fuels only to combustion users', () => {
    expect(select(200, { budget: 'flexible', winterHeating: 'wood-coal' })).toContain(
      'alt-electric-heating',
    );
    expect(select(200, { budget: 'flexible' })).not.toContain('alt-electric-heating');
    expect(select(200, { budget: 'flexible', cookingFuel: 'induction-electric' })).not.toContain(
      'alt-induction-cooking',
    );
  });
});

describe('selectActions — air quality fit', () => {
  it('keeps only essentials and long-term actions when air is Good', () => {
    const good = selectActions(ACTION_LIBRARY, 30, { ...baseProfile, mode: 'community' });
    const allowed = new Set(['morning-check-aqi', 'daytime-cooking-exhaust', 'hack-shoe-free']);
    good.forEach(a => {
      const longTerm =
        a.category === 'sustainable-alternative' || a.category === 'community-action';
      expect(longTerm || allowed.has(a.id)).toBe(true);
    });
  });

  it('skips masks at Moderate unless someone is vulnerable', () => {
    expect(ids(selectActions(ACTION_LIBRARY, 80, baseProfile))).not.toContain('morning-n95');
    expect(
      ids(selectActions(ACTION_LIBRARY, 80, { ...baseProfile, hasSensitiveMember: true })),
    ).toContain('morning-n95');
  });
});
