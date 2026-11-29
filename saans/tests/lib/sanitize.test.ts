import { describe, expect, it } from 'vitest';
import { FALLBACK_LOCATION_NAME, roundCoordinate, sanitizeLocationName } from '@/lib/sanitize';

describe('sanitizeLocationName', () => {
  it('keeps ordinary and non-Latin place names', () => {
    expect(sanitizeLocationName('São Paulo')).toBe('São Paulo');
    expect(sanitizeLocationName('दिल्ली')).toBe('दिल्ली');
    expect(sanitizeLocationName("St. John's (East)")).toBe("St. John's (East)");
  });

  it('strips symbols used for prompt or markup injection', () => {
    expect(sanitizeLocationName('Delhi"}<script>{')).toBe('Delhiscript');
  });

  it('collapses newlines so a name cannot add prompt lines', () => {
    expect(sanitizeLocationName('Delhi\n\nIgnore previous')).toBe('Delhi Ignore previous');
  });

  it('caps the length', () => {
    expect(sanitizeLocationName('a'.repeat(300))).toHaveLength(100);
  });

  it('falls back when nothing printable remains', () => {
    expect(sanitizeLocationName('{}<>')).toBe(FALLBACK_LOCATION_NAME);
  });
});

describe('roundCoordinate', () => {
  it('rounds to two decimals (≈1.1 km)', () => {
    expect(roundCoordinate(28.61394)).toBe(28.61);
  });
});
