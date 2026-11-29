import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import HourlyChart from '@/components/dashboard/HourlyChart';
import { expectNoAxeViolations } from '../helpers/axe';

const series = Array.from({ length: 50 }, (_, i) => (i === 5 ? null : 60 + i));

describe('HourlyChart', () => {
  it('renders a described SVG chart with a "now" marker and an SVG title element', async () => {
    const { container } = render(<HourlyChart hourlyAqi={series} currentIndex={13} />);
    // The SVG accessible name is supplied via <title> + aria-labelledby
    expect(screen.getByRole('img')).toBeInTheDocument();
    // Verify the <title> element exists for screen readers that prefer it
    expect(container.querySelector('svg title')).not.toBeNull();
    expect(container.querySelector('svg title')?.textContent).toMatch(
      /values range from 60 to 107/i,
    );
    expect(screen.getByText('Now (1 PM)')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('toggles to an accessible data table', async () => {
    const user = userEvent.setup();
    const { container } = render(<HourlyChart hourlyAqi={series} currentIndex={0} />);
    const toggle = screen.getByRole('button', { name: 'Show data table' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    const table = screen.getByRole('table', { name: /hourly aqi forecast/i });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(49);
    expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Today, 12 AM');
    expect(within(rows[6]).getAllByText('—')).toHaveLength(2);
    expect(within(rows[25]).getByRole('rowheader')).toHaveTextContent('Tomorrow, 12 AM');
    await expectNoAxeViolations(container);

    await user.click(screen.getByRole('button', { name: 'Show chart' }));
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('describes an empty forecast', () => {
    const { container } = render(<HourlyChart hourlyAqi={[]} currentIndex={0} />);
    expect(screen.getByRole('img')).toBeInTheDocument();
    expect(container.querySelector('svg title')?.textContent).toMatch(/no forecast data/i);
  });
});
