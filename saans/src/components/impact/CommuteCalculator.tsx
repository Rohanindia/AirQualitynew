'use client';

import { useMemo, useState } from 'react';
import { COMMUTE_LABELS, EMISSION_FACTORS, type CommuteMode } from '@/lib/constants';
import { calculateCommuteSavings, getGreenerAlternatives } from '@/lib/emissions';
import type { Profile } from '@/lib/schemas';
import { Card } from '@/components/ui/Card';
import { Disclosure } from '@/components/ui/Disclosure';
import { EstimateBadge } from '@/components/ui/EstimateBadge';

interface CommuteCalculatorProps {
  profile: Profile;
}

const HEADING_ID = 'commute-heading';
const SELECT_ID = 'alt-mode-select';

function SavingTile({
  label,
  value,
  unit,
  tone,
}: {
  label: string;
  value: number;
  unit: string;
  tone: 'green' | 'blue';
}) {
  const styles =
    tone === 'green'
      ? 'bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100'
      : 'bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100';
  return (
    <div className={`rounded-xl p-3 ${styles}`}>
      <p className="text-xs">{label}</p>
      <p className="text-2xl font-bold">{value} kg</p>
      <p className="text-xs">{unit}</p>
    </div>
  );
}

/**
 * Estimates CO₂e saved by switching to a greener commute mode.
 */
export default function CommuteCalculator({ profile }: CommuteCalculatorProps) {
  const { commuteMode, commuteKm, commuteDaysPerWeek } = profile;
  const alternatives = useMemo(() => getGreenerAlternatives(commuteMode), [commuteMode]);
  const [chosen, setChosen] = useState<CommuteMode | null>(null);
  // If the profile changed since the user picked, fall back to the cleanest option.
  const selected = chosen && alternatives.includes(chosen) ? chosen : alternatives[0];

  if (!selected) {
    return (
      <p className="rounded-xl bg-green-50 p-4 text-sm text-green-900 dark:bg-green-950 dark:text-green-100">
        <span aria-hidden="true">🌿 </span>
        Your commute mode ({COMMUTE_LABELS[commuteMode]}) already has zero or near-zero emissions.
        Great choice!
      </p>
    );
  }

  const savings = calculateCommuteSavings(commuteMode, selected, commuteKm, commuteDaysPerWeek);

  return (
    <Card labelledBy={HEADING_ID}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id={HEADING_ID} className="font-semibold">
            Commute CO₂ Savings
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Current: {COMMUTE_LABELS[commuteMode]} ({savings.currentFactor} kg CO₂e / km)
          </p>
        </div>
        <EstimateBadge />
      </div>

      <div className="mt-4">
        <label htmlFor={SELECT_ID} className="mb-1 block text-sm font-medium">
          Switch to
        </label>
        <select
          id={SELECT_ID}
          value={selected}
          onChange={e => setChosen(e.target.value as CommuteMode)}
          className="w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)]"
        >
          {alternatives.map(mode => (
            <option key={mode} value={mode}>
              {COMMUTE_LABELS[mode]} ({EMISSION_FACTORS[mode]} kg CO₂e / km)
            </option>
          ))}
        </select>
      </div>

      <div aria-live="polite">
        {savings.weeklyKgCO2e > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <SavingTile
              label="Weekly saving"
              value={savings.weeklyKgCO2e}
              unit="CO₂e"
              tone="green"
            />
            <SavingTile
              label="Annual saving"
              value={savings.annualKgCO2e}
              unit="CO₂e / year"
              tone="blue"
            />
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            No saving yet — add your commute distance and days in the profile above.
          </p>
        )}
      </div>

      <Disclosure summary="How is this calculated?">
        <p className="font-semibold text-[var(--color-foreground)]">Calculation method</p>
        <p>Formula: savings = km × 2 (round trip) × days/week × (current factor − new factor)</p>
        <p>
          Your commute: {commuteKm} km × 2 × {commuteDaysPerWeek} days × ({savings.currentFactor} −{' '}
          {savings.newFactor}) = {savings.weeklyKgCO2e} kg/week
        </p>
        <p>Annual = weekly × 52 weeks</p>
        <p className="font-medium text-amber-900 dark:text-amber-200">
          Factors are approximate averages. Actual values depend on vehicle age, occupancy, traffic,
          and driving conditions.
        </p>
      </Disclosure>
    </Card>
  );
}
