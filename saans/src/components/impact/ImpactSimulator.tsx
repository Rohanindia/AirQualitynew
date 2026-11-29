'use client';

import { useMemo, useState } from 'react';
import { findBestWindow, formatHour } from '@/lib/aqi';
import { DAYTIME_WINDOW, DEFAULT_TIME_BUDGET, MICROENVIRONMENT_FACTORS } from '@/lib/constants';
import { estimateExposure } from '@/lib/exposure';
import { Card } from '@/components/ui/Card';
import { Disclosure } from '@/components/ui/Disclosure';
import { EstimateBadge } from '@/components/ui/EstimateBadge';

interface ImpactSimulatorProps {
  hourlyPm25: ReadonlyArray<number | null>;
}

type Intervention = 'useN95' | 'usePurifier' | 'shiftToCleanWindow';

const HEADING_ID = 'impact-heading';
const INITIAL_TOGGLES: Record<Intervention, boolean> = {
  useN95: false,
  usePurifier: false,
  shiftToCleanWindow: false,
};

/**
 * What-if simulator: toggle protective actions and see the estimated change
 * in daily PM2.5 dose. All maths is deterministic and assumptions are shown.
 */
export default function ImpactSimulator({ hourlyPm25 }: ImpactSimulatorProps) {
  const [toggles, setToggles] = useState(INITIAL_TOGGLES);
  const bestWindow = useMemo(() => findBestWindow(hourlyPm25), [hourlyPm25]);

  const result = useMemo(
    () =>
      estimateExposure({ hourlyPm25, ...toggles, bestWindowStart: bestWindow?.startIndex ?? null }),
    [hourlyPm25, toggles, bestWindow],
  );

  const windowText = bestWindow
    ? ` (${formatHour(bestWindow.startHour)}–${formatHour(bestWindow.startHour + DAYTIME_WINDOW.lengthHours)})`
    : '';

  const options: Array<{ key: Intervention; label: string }> = [
    { key: 'useN95', label: 'Wear N95 mask outdoors & commuting' },
    { key: 'usePurifier', label: 'Run HEPA purifier indoors' },
    { key: 'shiftToCleanWindow', label: `Shift outdoor time to the cleanest window${windowText}` },
  ];

  const remainingPercent = 100 - result.reductionPercent;
  const { sleepIndoors, otherIndoors, commute, outdoors } = DEFAULT_TIME_BUDGET;
  const factors = MICROENVIRONMENT_FACTORS;

  return (
    <Card labelledBy={HEADING_ID}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id={HEADING_ID} className="font-semibold">
            Impact of Your Choices
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-muted)]">
            Estimated PM2.5 exposure — toggle actions to see your reduction
          </p>
        </div>
        <EstimateBadge />
      </div>

      <fieldset className="mt-4 space-y-3">
        <legend className="text-sm font-medium">What-if toggles</legend>
        {options.map(({ key, label }) => (
          <div key={key} className="flex items-center gap-3">
            <input
              id={`toggle-${key}`}
              type="checkbox"
              checked={toggles[key]}
              onChange={e => setToggles(prev => ({ ...prev, [key]: e.target.checked }))}
              className="h-5 w-5 shrink-0 rounded accent-[var(--color-primary)]"
            />
            <label htmlFor={`toggle-${key}`} className="cursor-pointer text-sm">
              {label}
            </label>
          </div>
        ))}
      </fieldset>

      <div className="mt-5">
        <div className="flex items-baseline justify-between">
          <span id="exposure-label" className="text-sm font-medium">
            Today&apos;s estimated exposure
          </span>
          <output
            aria-live="polite"
            className="text-2xl font-bold text-[var(--color-success-text)]"
          >
            −{result.reductionPercent}%
          </output>
        </div>
        <div
          role="meter"
          aria-labelledby="exposure-label"
          aria-valuenow={remainingPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${remainingPercent}% of baseline exposure`}
          className="mt-2 h-4 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-green-500 to-blue-600 transition-all duration-500"
            style={{ width: `${remainingPercent}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          Modified dose: {result.modifiedDose} vs baseline: {result.baselineDose} µg/m³·h
        </p>
      </div>

      <Disclosure summary="Show model assumptions">
        <p className="font-semibold text-[var(--color-foreground)]">
          Model assumptions (illustrative)
        </p>
        <p>
          Default day: {sleepIndoors}h sleep + {otherIndoors}h other time indoors, {commute}h
          commute, {outdoors}h outdoors
        </p>
        <p>
          Microenvironment factors: outdoors = {factors.outdoors}, indoors (natural ventilation) ={' '}
          {factors.indoorsNaturalVentilation}, indoors with HEPA purifier ={' '}
          {factors.indoorsWithPurifier}, outdoors with N95 = {factors.outdoorsWithN95}
        </p>
        <p>
          Actual exposure depends on activity, breathing rate, mask fit, purifier sizing, and room
          sealing — not modelled here.
        </p>
        <p>Not a substitute for professional health or occupational hygiene assessment.</p>
      </Disclosure>
    </Card>
  );
}
