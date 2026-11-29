'use client';

import { memo } from 'react';
import type { Action } from '@/lib/schemas';

interface ActionCardProps {
  action: Action;
  /** Language of the action text. */
  lang: string;
  checked: boolean;
  onToggle: (id: string) => void;
}

const COST_LABELS: Readonly<Record<Action['cost'], string>> = {
  free: 'Free',
  low: 'Low cost',
  medium: 'Medium cost',
};

const EFFORT_LABELS: Readonly<Record<Action['effort'], string>> = {
  easy: 'Easy',
  moderate: 'Moderate effort',
  hard: 'Hard',
};

const IMPACT_TEXT: Readonly<Record<Action['impact']['emissions'], string>> = {
  high: 'text-green-800 dark:text-green-300',
  medium: 'text-amber-800 dark:text-amber-300',
  low: 'text-blue-800 dark:text-blue-300',
  none: 'text-[var(--color-muted)]',
};

const TAG_CLASS =
  'rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1 text-xs';

/**
 * A single recommended action with a "done" checkbox. Memoised so toggling
 * one card does not re-render the rest of the plan.
 */
function ActionCard({ action, lang, checked, onToggle }: ActionCardProps) {
  const checkboxId = `action-${action.id}`;
  const detailsId = `${checkboxId}-details`;

  return (
    <li
      className={`rounded-xl border p-4 transition-colors ${
        checked
          ? 'border-green-600 bg-green-50 dark:bg-green-950/30'
          : 'border-[var(--color-border)] bg-[var(--color-background)]'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          onChange={() => onToggle(action.id)}
          aria-describedby={detailsId}
          className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--color-primary)]"
        />
        <div className="min-w-0 flex-1">
          <label
            htmlFor={checkboxId}
            className={`block cursor-pointer text-sm font-semibold leading-snug ${checked ? 'line-through' : ''}`}
          >
            <span className="sr-only">Mark as done: </span>
            <span lang={lang}>{action.title}</span>
          </label>

          <div id={detailsId} lang={lang}>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{action.why}</p>
            <p className="mt-2 text-xs italic text-[var(--color-muted)]">
              <span aria-hidden="true">💡 </span>
              {action.impact.estimate}
            </p>
          </div>

          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Action details">
            <li className={TAG_CLASS}>{COST_LABELS[action.cost]}</li>
            <li className={TAG_CLASS}>{EFFORT_LABELS[action.effort]}</li>
            <li className={`${TAG_CLASS} font-medium ${IMPACT_TEXT[action.impact.exposure]}`}>
              Exposure impact: {action.impact.exposure}
            </li>
            {action.impact.emissions !== 'none' && (
              <li className={`${TAG_CLASS} font-medium ${IMPACT_TEXT[action.impact.emissions]}`}>
                Emissions impact: {action.impact.emissions}
              </li>
            )}
          </ul>
        </div>
      </div>
    </li>
  );
}

export default memo(ActionCard);
