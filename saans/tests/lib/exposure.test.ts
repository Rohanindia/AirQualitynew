import { describe, expect, it } from 'vitest';
import { estimateExposure, type ExposureConfig } from '@/lib/exposure';

const flat = new Array(48).fill(100) as number[];
const config = (overrides: Partial<ExposureConfig> = {}): ExposureConfig => ({
  hourlyPm25: flat,
  useN95: false,
  usePurifier: false,
  shiftToCleanWindow: false,
  bestWindowStart: null,
  ...overrides,
});

describe('estimateExposure', () => {
  it('reports no reduction without interventions', () => {
    const result = estimateExposure(config());
    expect(result.baselineDose).toBeGreaterThan(0);
    expect(result.modifiedDose).toBe(result.baselineDose);
    expect(result.reductionPercent).toBe(0);
  });

  it('computes the documented baseline', () => {
    // 8h×100×0.6 + 12h×100×0.6 + 2h×100×1 + 2h×100×1 = 1600
    expect(estimateExposure(config()).baselineDose).toBe(1600);
  });

  it('returns zero for zero, empty or missing data', () => {
    expect(estimateExposure(config({ hourlyPm25: new Array(48).fill(0) })).baselineDose).toBe(0);
    expect(estimateExposure(config({ hourlyPm25: [] })).reductionPercent).toBe(0);
    expect(estimateExposure(config({ hourlyPm25: new Array(24).fill(null) })).baselineDose).toBe(0);
  });

  it('makes each intervention reduce exposure, and combinations reduce more', () => {
    const n95 = estimateExposure(config({ useN95: true }));
    const purifier = estimateExposure(config({ usePurifier: true }));
    const both = estimateExposure(config({ useN95: true, usePurifier: true }));
    expect(n95.reductionPercent).toBeGreaterThan(0);
    expect(purifier.reductionPercent).toBeGreaterThan(0);
    expect(both.modifiedDose).toBeLessThan(Math.min(n95.modifiedDose, purifier.modifiedDose));
    expect(both.reductionPercent).toBeLessThanOrEqual(100);
  });

  it('only shifts outdoor time when a window is known', () => {
    const hourly = new Array(48).fill(200) as number[];
    hourly[8] = 10;
    hourly[9] = 10;
    const shifted = estimateExposure(
      config({ hourlyPm25: hourly, shiftToCleanWindow: true, bestWindowStart: 8 }),
    );
    const unknown = estimateExposure(
      config({ hourlyPm25: hourly, shiftToCleanWindow: true, bestWindowStart: null }),
    );
    expect(shifted.modifiedDose).toBeLessThan(unknown.modifiedDose);
  });

  it('uses the whole-series mean when a slot has no data', () => {
    const sparse: (number | null)[] = new Array(48).fill(null);
    sparse[0] = 50;
    expect(estimateExposure(config({ hourlyPm25: sparse })).baselineDose).toBe(800);
  });

  it('honours a custom time budget', () => {
    const outdoorsAllDay = estimateExposure(
      config({ timeBudget: { sleepIndoors: 0, otherIndoors: 0, commute: 0, outdoors: 24 } }),
    );
    expect(outdoorsAllDay.baselineDose).toBe(2400);
  });
});
