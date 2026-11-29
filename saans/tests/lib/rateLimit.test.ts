import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RATE_LIMIT_MAX_TRACKED_CLIENTS, RATE_LIMITS } from '@/lib/constants';
import { checkRateLimit, clearRateLimitStore, getTrackedClientCount } from '@/lib/rateLimit';

describe('checkRateLimit', () => {
  beforeEach(() => {
    clearRateLimitStore();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('allows requests up to the limit and reports remaining quota', () => {
    const { maxRequests } = RATE_LIMITS.plan;
    for (let i = 1; i <= maxRequests; i++) {
      expect(checkRateLimit('1.1.1.1', 'plan')).toEqual({
        allowed: true,
        remaining: maxRequests - i,
        retryAfterMs: 0,
      });
    }
  });

  it('blocks once over the limit and says when to retry', () => {
    for (let i = 0; i < RATE_LIMITS.plan.maxRequests; i++) checkRateLimit('ip', 'plan');
    vi.advanceTimersByTime(10_000);
    expect(checkRateLimit('ip', 'plan')).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterMs: 50_000,
    });
  });

  it('frees capacity when the window slides', () => {
    for (let i = 0; i < RATE_LIMITS.plan.maxRequests; i++) checkRateLimit('ip', 'plan');
    vi.advanceTimersByTime(RATE_LIMITS.plan.windowMs);
    expect(checkRateLimit('ip', 'plan').allowed).toBe(true);
  });

  it('tracks buckets and clients independently', () => {
    for (let i = 0; i < RATE_LIMITS.plan.maxRequests; i++) checkRateLimit('ip', 'plan');
    expect(checkRateLimit('ip', 'general').allowed).toBe(true);
    expect(checkRateLimit('other', 'plan').allowed).toBe(true);
  });

  it('bounds memory by evicting idle, then oldest, clients', () => {
    checkRateLimit('idle-client', 'general');
    vi.advanceTimersByTime(RATE_LIMITS.general.windowMs);
    for (let i = 1; i < RATE_LIMIT_MAX_TRACKED_CLIENTS; i++)
      checkRateLimit(`client-${i}`, 'general');
    expect(getTrackedClientCount()).toBe(RATE_LIMIT_MAX_TRACKED_CLIENTS);

    checkRateLimit('newcomer', 'general');
    expect(getTrackedClientCount()).toBe(RATE_LIMIT_MAX_TRACKED_CLIENTS);

    checkRateLimit('another-newcomer', 'general');
    expect(getTrackedClientCount()).toBe(RATE_LIMIT_MAX_TRACKED_CLIENTS);
  });
});
