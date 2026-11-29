import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ImpactSimulator from '@/components/impact/ImpactSimulator';
import { expectNoAxeViolations } from '../helpers/axe';

const hourly = new Array(48).fill(100);
hourly[8] = 10;
hourly[9] = 10;

describe('ImpactSimulator', () => {
  it('starts at no reduction and is accessible', async () => {
    const { container } = render(<ImpactSimulator hourlyPm25={hourly} />);
    expect(screen.getByRole('region', { name: 'Impact of Your Choices' })).toBeInTheDocument();
    expect(screen.getByText('−0%')).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '100');
    await expectNoAxeViolations(container);
  });

  it('updates the estimate as interventions are toggled', async () => {
    const user = userEvent.setup();
    render(<ImpactSimulator hourlyPm25={hourly} />);
    await user.click(screen.getByLabelText(/wear n95/i));
    const afterMask = Number(screen.getByRole('meter').getAttribute('aria-valuenow'));
    expect(afterMask).toBeLessThan(100);

    await user.click(screen.getByLabelText(/hepa purifier/i));
    await user.click(screen.getByLabelText(/cleanest window \(8 AM–10 AM\)/i));
    expect(Number(screen.getByRole('meter').getAttribute('aria-valuenow'))).toBeLessThan(afterMask);

    await user.click(screen.getByLabelText(/wear n95/i));
    expect(screen.getByLabelText(/wear n95/i)).not.toBeChecked();
  });

  it('omits the window time when no clean window is known', () => {
    render(<ImpactSimulator hourlyPm25={new Array(48).fill(null)} />);
    expect(screen.getByLabelText('Shift outdoor time to the cleanest window')).toBeInTheDocument();
  });

  it('documents its assumptions', () => {
    render(<ImpactSimulator hourlyPm25={hourly} />);
    expect(screen.getByText('Show model assumptions')).toBeInTheDocument();
    expect(screen.getByText(/8h sleep \+ 12h other time indoors/)).toBeInTheDocument();
  });
});
