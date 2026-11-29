import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AqiCard from '@/components/dashboard/AqiCard';
import { makeAqiData } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

describe('AqiCard', () => {
  it('summarises current air quality accessibly', async () => {
    const { container } = render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(
      screen.getByRole('region', { name: 'Current air quality in Delhi' }),
    ).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('Unhealthy for Sensitive Groups')).toBeInTheDocument();
    expect(screen.getByText('55.3 µg/m³')).toBeInTheDocument();
    expect(screen.getByText('90.1 µg/m³')).toBeInTheDocument();
    const dominant = screen.getByText('Dominant pollutant').nextElementSibling;
    expect(dominant).toHaveTextContent('PM2.5');
    expect(screen.getByText(/modelled data/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows the upcoming best and worst windows', () => {
    const data = makeAqiData(150);
    data.hourly.us_aqi[16] = 40;
    data.hourly.us_aqi[17] = 40;
    data.hourly.us_aqi[18] = 300;
    data.hourly.us_aqi[19] = 300;
    render(<AqiCard data={data} locationName="Delhi" />);
    expect(screen.getByText('Today, 4 PM – 6 PM')).toBeInTheDocument();
    expect(screen.getByText('Today, 6 PM – 8 PM')).toBeInTheDocument();
  });

  it('handles missing readings and unparsable timestamps', () => {
    const data = makeAqiData(30, { pm2_5: null, pm10: null, time: 'not-a-date' });
    data.hourly.us_aqi.fill(null);
    render(<AqiCard data={data} locationName="Shimla" />);
    expect(screen.getByText('Good')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.getByText('not-a-date')).toBeInTheDocument();
    expect(screen.queryByText(/best time/i)).not.toBeInTheDocument();
  });
});
