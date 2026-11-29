'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useCheckedActions } from '@/hooks/useCheckedActions';
import { getAqiCategory } from '@/lib/aqi';
import { ROUTINE_SECTIONS, type RiskLevel } from '@/lib/constants';
import type { Action, Plan, PlanSource, Profile } from '@/lib/schemas';
import { Emoji } from '@/components/ui/Emoji';
import { ActionList } from './ActionList';
import { PLAN_HEADING_ID } from './ids';
import ShareButton from './ShareButton';

interface PlanViewProps {
  plan: Plan;
  aqi: number;
  source: PlanSource;
  locationName: string;
  language: Profile['language'];
  note?: string;
}

const RISK_BADGES: Readonly<
  Record<RiskLevel, { label: string; emoji: string; className: string }>
> = {
  low: {
    label: 'Low risk',
    emoji: '🟢',
    className: 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100',
  },
  moderate: {
    label: 'Moderate risk',
    emoji: '🟡',
    className: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100',
  },
  high: {
    label: 'High risk',
    emoji: '🟠',
    className: 'bg-orange-100 text-orange-900 dark:bg-orange-900 dark:text-orange-100',
  },
  'very-high': {
    label: 'Very high risk',
    emoji: '🔴',
    className: 'bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100',
  },
  severe: {
    label: 'Severe risk',
    emoji: '🟣',
    className: 'bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100',
  },
};

const SOURCE_BADGES: Readonly<
  Record<PlanSource, { label: string; emoji: string; className: string }>
> = {
  ai: {
    label: 'AI-personalized',
    emoji: '✦',
    className: 'bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100',
  },
  rules: {
    label: 'Rule-based plan',
    emoji: '📋',
    className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  },
};

const BADGE_CLASS = 'rounded-full px-3 py-1 text-xs font-semibold';

interface PlanSectionProps {
  id: string;
  title: string;
  emoji: string;
  children: ReactNode;
}

function PlanSection({ id, title, emoji, children }: PlanSectionProps) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h3 id={`${id}-heading`} className="text-base font-semibold">
        <Emoji symbol={emoji} />
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * Renders a generated plan: risk summary, daily routine, indoor hacks,
 * sustainable alternatives, community actions and sharing. Focus moves to
 * the headline when the plan appears so screen-reader users hear it.
 */
export default function PlanView({
  plan,
  aqi,
  source,
  locationName,
  language,
  note,
}: PlanViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { checked, toggle } = useCheckedActions();
  const category = getAqiCategory(aqi);
  const risk = RISK_BADGES[plan.riskLevel];
  const origin = SOURCE_BADGES[source];
  const contentLang = source === 'ai' ? language : 'en';

  useEffect(() => {
    headingRef.current?.focus();
  }, [plan]);

  const extraSections: Array<{
    id: string;
    title: string;
    emoji: string;
    actions: Action[];
    hint?: string;
  }> = [
    {
      id: 'indoor-hacks',
      title: 'Indoor Air Hacks',
      emoji: '🏠',
      actions: plan.indoorHacks,
      hint: 'Sorted free → low → medium cost',
    },
    {
      id: 'sustainable-alternatives',
      title: 'Sustainable Alternatives',
      emoji: '♻️',
      actions: plan.sustainableAlternatives,
    },
    {
      id: 'community-actions',
      title: 'Community Actions',
      emoji: '🤝',
      actions: plan.communityActions,
    },
  ];

  return (
    <article className="space-y-8">
      <header>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className={`${BADGE_CLASS} ${origin.className}`}>
            <Emoji symbol={origin.emoji} />
            {origin.label}
          </span>
          <span className={`${BADGE_CLASS} ${risk.className}`}>
            <Emoji symbol={risk.emoji} />
            {risk.label}
          </span>
          <span
            className={BADGE_CLASS}
            style={{ backgroundColor: category.color, color: category.textColor }}
          >
            AQI {aqi} · {category.label}
          </span>
        </div>

        <h2
          id={PLAN_HEADING_ID}
          ref={headingRef}
          lang={contentLang}
          tabIndex={-1}
          className="text-2xl font-bold leading-snug"
        >
          {plan.headline}
        </h2>
        <p lang={contentLang} className="mt-2 text-[var(--color-muted)]">
          {plan.summary}
        </p>
        {note && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <span aria-hidden="true">ℹ️ </span>
            {note}
          </p>
        )}
      </header>

      <PlanSection id="daily-routine" title="Low-Emission Daily Routine" emoji="📅">
        {ROUTINE_SECTIONS.filter(({ slot }) => plan.dailyRoutine[slot].length > 0).map(
          ({ slot, label, emoji }) => (
            <div key={slot}>
              <h4 className="mb-2 text-sm font-semibold text-[var(--color-muted)]">
                <Emoji symbol={emoji} />
                {label}
              </h4>
              <ActionList
                actions={plan.dailyRoutine[slot]}
                lang={contentLang}
                checked={checked}
                onToggle={toggle}
              />
            </div>
          ),
        )}
      </PlanSection>

      {extraSections
        .filter(section => section.actions.length > 0)
        .map(section => (
          <PlanSection key={section.id} id={section.id} title={section.title} emoji={section.emoji}>
            {section.hint && <p className="text-xs text-[var(--color-muted)]">{section.hint}</p>}
            <ActionList
              actions={section.actions}
              lang={contentLang}
              checked={checked}
              onToggle={toggle}
            />
          </PlanSection>
        ))}

      <PlanSection id="share" title="Share your plan" emoji="📤">
        <ShareButton plan={plan} locationName={locationName} aqi={aqi} />
      </PlanSection>
    </article>
  );
}
