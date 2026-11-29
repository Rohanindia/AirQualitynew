import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import PlanView from '@/components/plan/PlanView';
import { loadCheckedActions } from '@/lib/storage';
import type { PlanSource, Profile } from '@/lib/schemas';
import { makeAction, makePlan } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

function renderPlan({
  source = 'rules' as PlanSource,
  language = 'en' as Profile['language'],
  note,
  plan = makePlan(),
}: {
  source?: PlanSource;
  language?: Profile['language'];
  note?: string;
  plan?: ReturnType<typeof makePlan>;
} = {}) {
  return render(
    <PlanView
      plan={plan}
      aqi={180}
      source={source}
      locationName="Delhi"
      language={language}
      note={note}
    />,
  );
}

describe('PlanView', () => {
  it('renders badges, the headline and every non-empty section', async () => {
    const { container } = renderPlan();
    expect(screen.getByText('Rule-based plan')).toBeInTheDocument();
    expect(screen.getByText('High risk')).toBeInTheDocument();
    expect(screen.getByText('AQI 180 · Unhealthy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Protect your household');

    [
      'Low-Emission Daily Routine',
      'Indoor Air Hacks',
      'Sustainable Alternatives',
      'Community Actions',
      'Share your plan',
    ].forEach(name => expect(screen.getByRole('heading', { level: 3, name })).toBeInTheDocument());
    expect(screen.getByRole('heading', { level: 4, name: 'Morning' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 4, name: 'Daytime' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('moves focus to the headline', () => {
    renderPlan();
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
  });

  it('hides empty optional sections', () => {
    renderPlan({
      plan: makePlan({ indoorHacks: [], sustainableAlternatives: [], communityActions: [] }),
    });
    expect(screen.queryByRole('heading', { name: 'Indoor Air Hacks' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Community Actions' })).not.toBeInTheDocument();
  });

  it('marks AI Hindi content with lang="hi" and shows notes', () => {
    renderPlan({ source: 'ai', language: 'hi', note: 'Heads up' });
    expect(screen.getByText('AI-personalized')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('lang', 'hi');
    expect(screen.getByText('Action m1')).toHaveAttribute('lang', 'hi');
    expect(screen.getByText('Heads up')).toBeInTheDocument();
  });

  it('keeps rule-based plans in English even if Hindi was requested', () => {
    renderPlan({ source: 'rules', language: 'hi' });
    expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('lang', 'en');
  });

  it('lets users tick off actions and remembers them', async () => {
    const user = userEvent.setup();
    renderPlan();
    const checkbox = screen.getByRole('checkbox', { name: /mark as done: action m1/i });
    expect(checkbox).toHaveAccessibleDescription(/because m1 helps/i);
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(loadCheckedActions()).toEqual(['m1']);
    await user.click(checkbox);
    expect(loadCheckedActions()).toEqual([]);
  });

  it('shows cost, effort and impact tags, hiding "no emissions"', () => {
    renderPlan({
      plan: makePlan({
        dailyRoutine: {
          morning: [
            makeAction('x', {
              cost: 'medium',
              effort: 'moderate',
              impact: { exposure: 'low', emissions: 'none', estimate: 'e' },
            }),
          ],
          commute: [],
          daytime: [],
          evening: [],
          night: [],
        },
      }),
    });
    const tags = within(screen.getAllByRole('list', { name: 'Action details' })[0]);
    expect(tags.getByText('Medium cost')).toBeInTheDocument();
    expect(tags.getByText('Moderate effort')).toBeInTheDocument();
    expect(tags.getByText('Exposure impact: low')).toBeInTheDocument();
    expect(tags.queryByText(/Emissions impact/)).not.toBeInTheDocument();
  });

  it.each([
    ['low', 'Low risk'],
    ['moderate', 'Moderate risk'],
    ['very-high', 'Very high risk'],
    ['severe', 'Severe risk'],
  ] as const)('labels %s risk', (riskLevel, label) => {
    renderPlan({ plan: makePlan({ riskLevel }) });
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
