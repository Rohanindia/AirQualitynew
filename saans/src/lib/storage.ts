/**
 * @file Browser persistence for the household profile and completed actions.
 * Everything stays in `localStorage` on the user's device. Reads are
 * schema-validated so corrupted or tampered data can never crash the UI.
 */
import { z } from 'zod';
import { profileSchema, type Profile } from './schemas';

export const STORAGE_KEYS = {
  profile: 'saans_profile',
  checkedActions: 'saans_checked_actions',
} as const;

/** Upper bound on remembered action IDs (the library has ~40). */
const MAX_CHECKED_ACTIONS = 500;
const MAX_ACTION_ID_LENGTH = 80;

const checkedActionsSchema = z.array(z.string().max(MAX_ACTION_ID_LENGTH)).max(MAX_CHECKED_ACTIONS);

/** Returns `localStorage`, or null when unavailable (SSR, privacy mode, blocked). */
function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, schema: z.ZodType<T>): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (raw == null) return null;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    getStorage()?.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled: persistence is best-effort.
  }
}

/** Saves the household profile. */
export function saveProfile(profile: Profile): void {
  writeJson(STORAGE_KEYS.profile, profile);
}

/**
 * Loads the saved household profile, or null if absent or invalid. Fields
 * missing from older saved versions are filled with schema defaults.
 */
export function loadProfile(): Profile | null {
  return readJson(STORAGE_KEYS.profile, profileSchema);
}

/** Saves the IDs of actions the user has marked as done. */
export function saveCheckedActions(ids: readonly string[]): void {
  writeJson(STORAGE_KEYS.checkedActions, ids);
}

/** Loads the IDs of completed actions (empty when absent or invalid). */
export function loadCheckedActions(): string[] {
  return readJson(STORAGE_KEYS.checkedActions, checkedActionsSchema) ?? [];
}

/** Removes all Saans data from this device. */
export function clearAllData(): void {
  const storage = getStorage();
  try {
    storage?.removeItem(STORAGE_KEYS.profile);
    storage?.removeItem(STORAGE_KEYS.checkedActions);
  } catch {
    // Storage disabled: nothing to clear.
  }
}
