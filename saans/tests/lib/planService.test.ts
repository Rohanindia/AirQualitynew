import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateAiPlan } from '@/lib/llm';
import { fetchAirQuality } from '@/lib/openmeteo';
import { createPlan, HINDI_FALLBACK_NOTE } from '@/lib/planService';
import { baseProfile, makeAqiData, makePlan } from '../helpers/fixtures';

vi.mock('@/lib/openmeteo', () => ({ fetchAirQuality: vi.fn() }));
vi.mock('@/lib/llm', () => ({ generateAiPlan: vi.fn() }));

const input = { lat: 28.61, lon: 77.21, locationName: 'Delhi', profile: baseProfile };

describe('createPlan', () => {
  beforeEach(() => {
    vi.mocked(fetchAirQuality).mockResolvedValue(makeAqiData(180));
  });

  it('returns the AI plan when available', async () => {
    const plan = makePlan();
    vi.mocked(generateAiPlan).mockResolvedValue(plan);
    expect(await createPlan(input)).toEqual({ source: 'ai', plan, aqi: makeAqiData(180) });
  });

  it('falls back to rules without a note for English', async () => {
    vi.mocked(generateAiPlan).mockResolvedValue(null);
    const result = await createPlan(input);
    expect(result.source).toBe('rules');
    expect(result.note).toBeUndefined();
  });

  it('adds a note when a Hindi plan falls back to English rules', async () => {
    vi.mocked(generateAiPlan).mockResolvedValue(null);
    const result = await createPlan({ ...input, profile: { ...baseProfile, language: 'hi' } });
    expect(result.note).toBe(HINDI_FALLBACK_NOTE);
  });

  it('propagates upstream failures', async () => {
    vi.mocked(fetchAirQuality).mockRejectedValue(new Error('down'));
    await expect(createPlan(input)).rejects.toThrow('down');
  });
});
