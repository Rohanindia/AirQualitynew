import { describe, expect, it } from 'vitest';
import { EMISSION_FACTORS } from '@/lib/constants';
import { calculateCommuteSavings, getGreenerAlternatives } from '@/lib/emissions';

describe('calculateCommuteSavings', () => {
  it('car → metro: 10 km × 2 × 5 days × 0.14 = 14 kg/week', () => {
    const result = calculateCommuteSavings('car', 'metro', 10, 5);
    expect(result).toEqual({
      weeklyKgCO2e: 14,
      annualKgCO2e: 728,
      currentFactor: 0.17,
      newFactor: 0.03,
    });
  });

  it('car → cycle saves the full car emissions', () => {
    expect(calculateCommuteSavings('car', 'cycle', 5, 5).weeklyKgCO2e).toBeCloseTo(8.5);
  });

  it('two-wheeler → walk', () => {
    expect(calculateCommuteSavings('two-wheeler', 'walk', 3, 5).weeklyKgCO2e).toBeCloseTo(1.8);
  });

  it('never reports a negative saving', () => {
    expect(calculateCommuteSavings('metro', 'car', 10, 5)).toMatchObject({
      weeklyKgCO2e: 0,
      annualKgCO2e: 0,
    });
  });

  it('is zero for zero distance or days', () => {
    expect(calculateCommuteSavings('car', 'metro', 0, 5).weeklyKgCO2e).toBe(0);
    expect(calculateCommuteSavings('car', 'metro', 10, 0).weeklyKgCO2e).toBe(0);
  });
});

describe('getGreenerAlternatives', () => {
  it('lists lower-emission modes, cleanest first', () => {
    const alternatives = getGreenerAlternatives('car');
    expect(alternatives).toEqual([
      'walk',
      'cycle',
      'work-from-home',
      'metro',
      'two-wheeler',
      'bus',
    ]);
    alternatives.slice(1).forEach((mode, i) => {
      expect(EMISSION_FACTORS[alternatives[i]]).toBeLessThanOrEqual(EMISSION_FACTORS[mode]);
    });
  });

  it('is empty for zero-emission modes', () => {
    expect(getGreenerAlternatives('walk')).toEqual([]);
  });
});
