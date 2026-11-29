import { describe, expect, it } from 'vitest';
import { clamp, meanOf, parseBoundedNumber, roundTo } from '@/lib/math';

describe('math helpers', () => {
  it('rounds to decimals', () => {
    expect(roundTo(1.236, 2)).toBe(1.24);
    expect(roundTo(1.5)).toBe(2);
  });

  it('clamps to a range', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });

  it('averages non-null values', () => {
    expect(meanOf([1, null, 3, undefined])).toBe(2);
    expect(meanOf([null])).toBeNull();
  });

  it('parses and clamps numeric input', () => {
    expect(parseBoundedNumber('7', 0, 5, true)).toBe(5);
    expect(parseBoundedNumber('2.7', 0, 5, true)).toBe(2);
    expect(parseBoundedNumber('2.5', 0, 5, false)).toBe(2.5);
    expect(parseBoundedNumber('', 1, 5, true)).toBe(1);
    expect(parseBoundedNumber('abc', 0, 5, false)).toBe(0);
  });
});
