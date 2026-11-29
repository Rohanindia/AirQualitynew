import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import CommuteCalculator from '@/components/impact/CommuteCalculator';
import type { Profile } from '@/lib/schemas';
import { baseProfile } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const renderFor = (profile: Partial<Profile>) =>
  render(<CommuteCalculator profile={{ ...baseProfile, ...profile }} />);

describe('CommuteCalculator', () => {
  it('shows savings for the cleanest alternative and is accessible', async () => {
    const { container } = renderFor({ commuteMode: 'car' });
    expect(screen.getByRole('region', { name: /commute co₂ savings/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Switch to')).toHaveValue('walk');
    expect(screen.getByText('17 kg')).toBeInTheDocument(); // 10 × 2 × 5 × 0.17
    expect(screen.getByText('884 kg')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('recalculates when another mode is chosen', async () => {
    const user = userEvent.setup();
    renderFor({ commuteMode: 'car' });
    await user.selectOptions(screen.getByLabelText('Switch to'), 'metro');
    expect(screen.getByText('14 kg')).toBeInTheDocument();
  });

  it('falls back to a valid option when the profile changes', async () => {
    const user = userEvent.setup();
    const { rerender } = renderFor({ commuteMode: 'car' });
    await user.selectOptions(screen.getByLabelText('Switch to'), 'bus');
    rerender(<CommuteCalculator profile={{ ...baseProfile, commuteMode: 'bus' }} />);
    expect(screen.getByLabelText('Switch to')).toHaveValue('walk');
  });

  it('explains when there is nothing to save yet', () => {
    renderFor({ commuteMode: 'car', commuteKm: 0 });
    expect(screen.getByText(/no saving yet/i)).toBeInTheDocument();
  });

  it('congratulates zero-emission commuters', () => {
    renderFor({ commuteMode: 'cycle' });
    expect(screen.getByText(/already has zero or near-zero emissions/i)).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
