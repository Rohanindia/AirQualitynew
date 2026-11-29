import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ProfileForm from '@/components/profile/ProfileForm';
import { DEFAULT_PROFILE } from '@/lib/profileOptions';
import { loadProfile, saveProfile } from '@/lib/storage';
import { expectNoAxeViolations } from '../helpers/axe';

function setup(isLoading = false) {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  const utils = render(<ProfileForm onSubmit={onSubmit} isLoading={isLoading} />);
  return { ...utils, onSubmit, user };
}

describe('ProfileForm', () => {
  it('is accessible and grouped into fieldsets', async () => {
    const { container } = setup();
    expect(screen.getByRole('form', { name: 'Household profile' })).toBeInTheDocument();
    expect(screen.getAllByRole('group').map(g => g.querySelector('legend')?.textContent)).toEqual([
      'Household',
      'Commute',
      'Home and energy',
      'Plan',
    ]);
    expect(screen.getByLabelText(/more sensitive/i)).toHaveAccessibleDescription(/asthma/i);
    await expectNoAxeViolations(container);
  });

  it('submits the defaults', async () => {
    const { user, onSubmit } = setup();
    await user.click(screen.getByRole('button', { name: /generate my plan/i }));
    expect(onSubmit).toHaveBeenCalledWith(DEFAULT_PROFILE);
  });

  it('restores a saved profile', () => {
    saveProfile({ ...DEFAULT_PROFILE, budget: 'flexible', childrenUnder12: 3 });
    setup();
    expect(screen.getByLabelText('Budget for new items')).toHaveValue('flexible');
    expect(screen.getByLabelText('Children under 12')).toHaveValue(3);
  });

  it('updates, clamps and persists every kind of field', async () => {
    const { user, onSubmit } = setup();
    await user.selectOptions(screen.getByLabelText('Mode'), 'community');
    await user.selectOptions(screen.getByLabelText('Budget for new items'), 'low');
    await user.clear(screen.getByLabelText('Children under 12'));
    await user.type(screen.getByLabelText('Children under 12'), '99');
    await user.type(screen.getByLabelText('Seniors aged 60+'), '1');
    await user.click(screen.getByLabelText(/more sensitive/i));
    await user.selectOptions(screen.getByLabelText('Main commute mode'), 'car');
    await user.clear(screen.getByLabelText(/commute distance/i));
    await user.type(screen.getByLabelText(/commute distance/i), '12.5');
    await user.clear(screen.getByLabelText('Commute days per week'));
    await user.type(screen.getByLabelText('Commute days per week'), '9');
    await user.selectOptions(screen.getByLabelText('Home type'), 'house');
    await user.selectOptions(screen.getByLabelText('Cooking fuel'), 'wood-dung-coal');
    await user.selectOptions(screen.getByLabelText('Winter heating'), 'wood-coal');
    await user.click(screen.getByLabelText('I have an air purifier'));
    await user.selectOptions(screen.getByLabelText('Plan language'), 'hi');

    const expected = {
      mode: 'community',
      budget: 'low',
      childrenUnder12: 20,
      seniors60Plus: 1,
      hasSensitiveMember: true,
      commuteMode: 'car',
      commuteKm: 12.5,
      commuteDaysPerWeek: 7,
      homeType: 'house',
      cookingFuel: 'wood-dung-coal',
      winterHeating: 'wood-coal',
      hasAirPurifier: true,
      language: 'hi',
    };
    expect(loadProfile()).toEqual(expected);
    await user.click(screen.getByRole('button', { name: /generate my plan/i }));
    expect(onSubmit).toHaveBeenCalledWith(expected);
  });

  it('hides commute distance for people who work from home', async () => {
    const { user } = setup();
    await user.selectOptions(screen.getByLabelText('Main commute mode'), 'work-from-home');
    expect(screen.queryByLabelText(/commute distance/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Commute days per week')).not.toBeInTheDocument();
  });

  it('clears saved data and confirms it', async () => {
    saveProfile({ ...DEFAULT_PROFILE, budget: 'flexible' });
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Clear my data' }));
    expect(loadProfile()).toBeNull();
    expect(screen.getByLabelText('Budget for new items')).toHaveValue('free');
    expect(screen.getByRole('status')).toHaveTextContent('Saved data cleared.');
  });

  it('shows a busy, disabled submit button while generating', () => {
    setup(true);
    const button = screen.getByRole('button', { name: /generating plan/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
