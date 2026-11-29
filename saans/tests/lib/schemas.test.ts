import { describe, expect, it } from 'vitest';
import {
  airQuerySchema,
  geocodeQuerySchema,
  planRequestSchema,
  planSchema,
  profileSchema,
} from '@/lib/schemas';
import { makePlan } from '../helpers/fixtures';

describe('profileSchema', () => {
  it('fills defaults for an empty object', () => {
    const result = profileSchema.parse({});
    expect(result).toMatchObject({ mode: 'family', budget: 'free', language: 'en' });
  });

  it('coerces numeric strings', () => {
    expect(profileSchema.parse({ childrenUnder12: '3' }).childrenUnder12).toBe(3);
  });

  it.each([
    { commuteMode: 'rocket' },
    { language: 'fr' },
    { childrenUnder12: 25 },
    { commuteDaysPerWeek: 8 },
    { childrenUnder12: 1.5 },
    { unknownField: 'unexpected' },
  ])('rejects %o', input => {
    expect(profileSchema.safeParse(input).success).toBe(false);
  });

  it('accepts a complete profile', () => {
    const result = profileSchema.safeParse({
      mode: 'community',
      childrenUnder12: 2,
      seniors60Plus: 1,
      hasSensitiveMember: true,
      commuteMode: 'car',
      commuteKm: 15,
      commuteDaysPerWeek: 5,
      homeType: 'house',
      cookingFuel: 'wood-dung-coal',
      winterHeating: 'wood-coal',
      hasAirPurifier: false,
      budget: 'flexible',
      language: 'hi',
    });
    expect(result.success).toBe(true);
  });
});

describe('airQuerySchema', () => {
  it('coerces string coordinates', () => {
    expect(airQuerySchema.parse({ lat: '28.61', lon: '77.21' })).toEqual({
      lat: 28.61,
      lon: 77.21,
    });
  });

  it.each([
    { lat: '95', lon: '0' },
    { lat: '-95', lon: '0' },
    { lat: '0', lon: '200' },
    { lat: 'abc', lon: '0' },
    { lat: null, lon: null },
    { lat: '', lon: '' },
  ])('rejects %o', input => {
    expect(airQuerySchema.safeParse(input).success).toBe(false);
  });
});

describe('geocodeQuerySchema', () => {
  it('trims before checking length', () => {
    expect(geocodeQuerySchema.safeParse({ q: '   ' }).success).toBe(false);
    expect(geocodeQuerySchema.parse({ q: '  Pune ' }).q).toBe('Pune');
  });

  it('rejects missing and oversized queries', () => {
    expect(geocodeQuerySchema.safeParse({ q: null }).success).toBe(false);
    expect(geocodeQuerySchema.safeParse({ q: 'x'.repeat(101) }).success).toBe(false);
  });
});

describe('planRequestSchema', () => {
  const valid = { lat: 28.61, lon: 77.21, locationName: 'Delhi', profile: {} };

  it('accepts a valid request', () => {
    expect(planRequestSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects unknown top-level keys', () => {
    expect(planRequestSchema.safeParse({ ...valid, extraKey: 123 }).success).toBe(false);
  });

  it('sanitises the place name', () => {
    expect(planRequestSchema.parse({ ...valid, locationName: 'Delhi\n"}' }).locationName).toBe(
      'Delhi',
    );
  });

  it('defaults a missing place name', () => {
    expect(planRequestSchema.parse({ lat: 0, lon: 0, profile: {} }).locationName).toBe('your area');
  });

  it('rejects oversized names and bad coordinates', () => {
    expect(planRequestSchema.safeParse({ ...valid, locationName: 'x'.repeat(200) }).success).toBe(
      false,
    );
    expect(planRequestSchema.safeParse({ ...valid, lat: 999 }).success).toBe(false);
  });
});

describe('planSchema', () => {
  it('accepts a well-formed plan', () => {
    expect(planSchema.safeParse(makePlan()).success).toBe(true);
  });

  it('rejects runaway AI output', () => {
    const plan = makePlan({ headline: 'x'.repeat(500) });
    expect(planSchema.safeParse(plan).success).toBe(false);
  });
});
