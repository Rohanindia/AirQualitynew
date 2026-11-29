import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PROFILE } from '@/lib/profileOptions';
import {
  clearAllData,
  loadCheckedActions,
  loadProfile,
  saveCheckedActions,
  saveProfile,
  STORAGE_KEYS,
} from '@/lib/storage';

function stubStorage(overrides: Partial<Storage>) {
  vi.stubGlobal('localStorage', { ...localStorage, ...overrides });
}

describe('storage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('round-trips the profile', () => {
    const profile = { ...DEFAULT_PROFILE, budget: 'low' as const, childrenUnder12: 2 };
    saveProfile(profile);
    expect(loadProfile()).toEqual(profile);
  });

  it('round-trips checked actions', () => {
    saveCheckedActions(['a', 'b']);
    expect(loadCheckedActions()).toEqual(['a', 'b']);
  });

  it('returns empty values when nothing is stored', () => {
    expect(loadProfile()).toBeNull();
    expect(loadCheckedActions()).toEqual([]);
  });

  it('fills fields missing from older saved versions with defaults', () => {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify({ budget: 'low' }));
    expect(loadProfile()).toMatchObject({ budget: 'low', mode: 'family' });
  });

  it('ignores corrupted or tampered data', () => {
    localStorage.setItem(STORAGE_KEYS.profile, '{not json');
    localStorage.setItem(STORAGE_KEYS.checkedActions, JSON.stringify([1, 2]));
    expect(loadProfile()).toBeNull();
    expect(loadCheckedActions()).toEqual([]);
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify({ budget: 'unlimited' }));
    expect(loadProfile()).toBeNull();
  });

  it('clears all data', () => {
    saveProfile(DEFAULT_PROFILE);
    saveCheckedActions(['a']);
    clearAllData();
    expect(loadProfile()).toBeNull();
    expect(loadCheckedActions()).toEqual([]);
  });

  it('is a no-op when storage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(() => saveProfile(DEFAULT_PROFILE)).not.toThrow();
    expect(loadProfile()).toBeNull();
    expect(() => clearAllData()).not.toThrow();
  });

  it('survives storage that throws on access', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      expect(loadCheckedActions()).toEqual([]);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    }
  });

  it('swallows quota and removal errors', () => {
    stubStorage({
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => saveCheckedActions(['a'])).not.toThrow();
    expect(() => clearAllData()).not.toThrow();
  });
});
