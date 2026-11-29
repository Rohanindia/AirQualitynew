'use client';

import { useState, type FormEvent } from 'react';
import { useTransientFlag } from '@/hooks/useTransientFlag';
import { parseBoundedNumber } from '@/lib/math';
import {
  BUDGET_OPTIONS,
  COMMUTE_OPTIONS,
  COOKING_OPTIONS,
  DEFAULT_PROFILE,
  HEATING_OPTIONS,
  HOME_OPTIONS,
  LANGUAGE_OPTIONS,
  MODE_OPTIONS,
  PROFILE_LIMITS,
} from '@/lib/profileOptions';
import type { Profile } from '@/lib/schemas';
import { clearAllData, loadProfile, saveProfile } from '@/lib/storage';
import { Spinner } from '@/components/ui/Spinner';
import { CheckboxField, FieldGroup, NumberField, SelectField } from './FormFields';

interface ProfileFormProps {
  onSubmit: (profile: Profile) => void;
  isLoading: boolean;
}

/**
 * Household profile form. Values persist to localStorage as they change and
 * are only sent to the server when the user asks for a plan.
 */
export default function ProfileForm({ onSubmit, isLoading }: ProfileFormProps) {
  const [profile, setProfile] = useState<Profile>(() => loadProfile() ?? DEFAULT_PROFILE);
  const [cleared, flashCleared] = useTransientFlag();

  const update = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    const next = { ...profile, [key]: value };
    setProfile(next);
    saveProfile(next);
  };

  const updateCount = (key: 'childrenUnder12' | 'seniors60Plus', raw: string) =>
    update(
      key,
      parseBoundedNumber(raw, PROFILE_LIMITS.people.min, PROFILE_LIMITS.people.max, true),
    );

  const handleClear = () => {
    clearAllData();
    setProfile(DEFAULT_PROFILE);
    flashCleared();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(profile);
  };

  const commutes = profile.commuteMode !== 'work-from-home';

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Household profile" className="space-y-8">
      <FieldGroup legend="Household">
        <SelectField
          id="profile-mode"
          label="Mode"
          value={profile.mode}
          options={MODE_OPTIONS}
          onChange={v => update('mode', v)}
        />
        <SelectField
          id="profile-budget"
          label="Budget for new items"
          value={profile.budget}
          options={BUDGET_OPTIONS}
          onChange={v => update('budget', v)}
        />
        <NumberField
          id="profile-children"
          label="Children under 12"
          value={profile.childrenUnder12}
          {...PROFILE_LIMITS.people}
          onChange={raw => updateCount('childrenUnder12', raw)}
        />
        <NumberField
          id="profile-seniors"
          label="Seniors aged 60+"
          value={profile.seniors60Plus}
          {...PROFILE_LIMITS.people}
          onChange={raw => updateCount('seniors60Plus', raw)}
        />
        <div className="sm:col-span-2">
          <CheckboxField
            id="profile-sensitive"
            label="Someone is more sensitive to air pollution"
            hint="Asthma, heart/lung condition, or pregnancy"
            checked={profile.hasSensitiveMember}
            onChange={v => update('hasSensitiveMember', v)}
          />
        </div>
      </FieldGroup>

      <FieldGroup legend="Commute">
        <SelectField
          id="profile-commute-mode"
          label="Main commute mode"
          value={profile.commuteMode}
          options={COMMUTE_OPTIONS}
          onChange={v => update('commuteMode', v)}
        />
        {commutes && (
          <NumberField
            id="profile-commute-km"
            label="One-way commute distance (km)"
            value={profile.commuteKm}
            {...PROFILE_LIMITS.commuteKm}
            onChange={raw =>
              update(
                'commuteKm',
                parseBoundedNumber(
                  raw,
                  PROFILE_LIMITS.commuteKm.min,
                  PROFILE_LIMITS.commuteKm.max,
                  false,
                ),
              )
            }
          />
        )}
        {commutes && (
          <NumberField
            id="profile-commute-days"
            label="Commute days per week"
            value={profile.commuteDaysPerWeek}
            {...PROFILE_LIMITS.commuteDays}
            onChange={raw =>
              update(
                'commuteDaysPerWeek',
                parseBoundedNumber(
                  raw,
                  PROFILE_LIMITS.commuteDays.min,
                  PROFILE_LIMITS.commuteDays.max,
                  true,
                ),
              )
            }
          />
        )}
      </FieldGroup>

      <FieldGroup legend="Home and energy">
        <SelectField
          id="profile-home-type"
          label="Home type"
          value={profile.homeType}
          options={HOME_OPTIONS}
          onChange={v => update('homeType', v)}
        />
        <SelectField
          id="profile-cooking"
          label="Cooking fuel"
          value={profile.cookingFuel}
          options={COOKING_OPTIONS}
          onChange={v => update('cookingFuel', v)}
        />
        <SelectField
          id="profile-heating"
          label="Winter heating"
          value={profile.winterHeating}
          options={HEATING_OPTIONS}
          onChange={v => update('winterHeating', v)}
        />
        <div className="self-end">
          <CheckboxField
            id="profile-purifier"
            label="I have an air purifier"
            checked={profile.hasAirPurifier}
            onChange={v => update('hasAirPurifier', v)}
          />
        </div>
      </FieldGroup>

      <FieldGroup legend="Plan">
        <SelectField
          id="profile-language"
          label="Plan language"
          value={profile.language}
          options={LANGUAGE_OPTIONS}
          onChange={v => update('language', v)}
        />
      </FieldGroup>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-semibold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
        >
          {isLoading ? (
            <>
              <Spinner className="h-4 w-4" />
              Generating plan…
            </>
          ) : (
            <>
              <span aria-hidden="true">✦</span> Generate my plan
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-xl border border-[var(--color-border-strong)] px-4 py-3 text-sm hover:bg-[var(--color-border)]"
        >
          Clear my data
        </button>
        <p role="status" className="text-sm text-[var(--color-success-text)]">
          {cleared ? 'Saved data cleared.' : ''}
        </p>
      </div>
    </form>
  );
}
