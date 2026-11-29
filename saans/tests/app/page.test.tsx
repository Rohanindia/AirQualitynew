import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { jsonResponse, makeAqiData, makePlanResponse } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const fetchMock = vi.fn<typeof fetch>();

function routeFetch(handlers: { air?: () => Promise<Response>; plan?: () => Promise<Response> }) {
  fetchMock.mockImplementation(async input => {
    const url = String(input);
    if (url.startsWith('/api/air'))
      return (handlers.air ?? (async () => jsonResponse(makeAqiData(180))))();
    if (url.startsWith('/api/plan'))
      return (handlers.plan ?? (async () => jsonResponse(makePlanResponse())))();
    return jsonResponse([]);
  });
}

describe('HomePage (integration)', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    routeFetch({});
  });

  it('walks through location → AQI dashboard → plan → impact tools', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    expect(
      await screen.findByRole('region', { name: /current air quality in delhi/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '48-Hour AQI Forecast' })).toBeInTheDocument();
    expect(screen.getByText(/Air quality for Delhi: AQI 180, Unhealthy\./)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/air?lat=28.61&lon=77.21', expect.anything());

    await user.click(screen.getByRole('button', { name: /generate my plan/i }));
    // PlanView, ImpactSimulator and CommuteCalculator are lazy-loaded inside a
    // <Suspense> boundary; allow extra time for the dynamic chunks to resolve,
    // especially when the test runner is slowed by coverage instrumentation.
    const planRegion = await screen.findByRole(
      'region',
      { name: /protect your household/i },
      { timeout: 10_000 },
    );
    expect(within(planRegion).getByText('Rule-based plan')).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Impact of Your Choices' }, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /commute co₂ savings/i })).toBeInTheDocument();

    const [, init] = fetchMock.mock.calls.find(([url]) => String(url) === '/api/plan')!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      lat: 28.61,
      lon: 77.21,
      locationName: 'Delhi',
    });
    await expectNoAxeViolations(container);
  }, 20_000);

  it('shows an error when air quality cannot be loaded', async () => {
    routeFetch({
      air: async () => jsonResponse({ error: 'Air quality service unavailable.' }, 502),
    });
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Air quality service unavailable.');
  });

  it('shows an error when the plan fails and lets the user retry', async () => {
    routeFetch({ plan: async () => jsonResponse({ error: 'Too many requests.' }, 429) });
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    await user.click(await screen.findByRole('button', { name: /generate my plan/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests.');
  });

  it('shows loading states and clears the old plan when the location changes', async () => {
    let releaseAir: () => void = () => {};
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    await user.click(await screen.findByRole('button', { name: /generate my plan/i }));
    await screen.findByRole('region', { name: /protect your household/i });

    routeFetch({
      air: () =>
        new Promise(resolve => (releaseAir = () => resolve(jsonResponse(makeAqiData(40))))),
    });
    await user.click(screen.getByRole('button', { name: 'Patna' }));
    expect(screen.getByText('Loading air quality data…')).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /protect your household/i }),
    ).not.toBeInTheDocument();

    releaseAir();
    await waitFor(() =>
      expect(screen.getByText(/Air quality for Patna: AQI 40, Good\./)).toBeInTheDocument(),
    );
  });

  it('shows a plan-generation spinner', async () => {
    let releasePlan: () => void = () => {};
    routeFetch({
      plan: () =>
        new Promise(resolve => (releasePlan = () => resolve(jsonResponse(makePlanResponse())))),
    });
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    await user.click(await screen.findByRole('button', { name: /generate my plan/i }));
    expect(screen.getByText('Generating your personalized plan…')).toBeInTheDocument();
    releasePlan();
    expect(
      await screen.findByRole('region', { name: /protect your household/i }),
    ).toBeInTheDocument();
  });
});
