import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LocationSearch from '@/components/location/LocationSearch';
import { jsonResponse } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

const places = [
  {
    id: 1,
    name: 'Mumbai',
    latitude: 19.07,
    longitude: 72.87,
    country: 'India',
    admin1: 'Maharashtra',
  },
  { id: 2, name: 'Mumbra', latitude: 19.17, longitude: 73.02 },
];

const fetchMock = vi.fn<typeof fetch>();

function setup() {
  const onSelect = vi.fn();
  const user = userEvent.setup();
  const utils = render(<LocationSearch onSelect={onSelect} />);
  const input = screen.getByRole('combobox', { name: /search any city/i });
  return { ...utils, onSelect, user, input };
}

async function openSuggestions(user: ReturnType<typeof userEvent.setup>, input: HTMLElement) {
  await user.type(input, 'Mum');
  await screen.findByRole('option', { name: /Mumbai/ });
}

function stubGeolocation(getCurrentPosition: Geolocation['getCurrentPosition']) {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
}

describe('LocationSearch', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(jsonResponse(places));
    vi.stubGlobal('fetch', fetchMock);
  });

  it('renders an accessible combobox and quick-pick chips', async () => {
    const { container, input } = setup();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Delhi' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /use my current location/i })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('selects a quick-pick city', async () => {
    const { user, onSelect, input } = setup();
    await user.click(screen.getByRole('button', { name: 'Delhi' }));
    expect(onSelect).toHaveBeenCalledWith({ name: 'Delhi', lat: 28.61, lon: 77.21 });
    expect(input).toHaveValue('Delhi');
    expect(screen.getByRole('button', { name: 'Delhi' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows suggestions and selects with the keyboard', async () => {
    const { user, onSelect, input, container } = setup();
    await openSuggestions(user, input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('2 suggestions available.')).toHaveAttribute('aria-live', 'polite');
    await expectNoAxeViolations(container);

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(input).toHaveAttribute('aria-activedescendant', 'location-option-0');
    expect(screen.getByRole('option', { name: /Mumbai/ })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith({ name: 'Mumbai', lat: 19.07, lon: 72.87 });
    expect(input).toHaveValue('Mumbai, Maharashtra, India');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('selects a suggestion with the mouse', async () => {
    const { user, onSelect, input } = setup();
    await openSuggestions(user, input);
    const option = screen.getByRole('option', { name: 'Mumbra' });
    fireEvent.mouseEnter(option);
    expect(option).toHaveAttribute('aria-selected', 'true');
    fireEvent.mouseDown(screen.getByRole('listbox'));
    await user.click(option);
    expect(onSelect).toHaveBeenCalledWith({ name: 'Mumbra', lat: 19.17, lon: 73.02 });
  });

  it('closes with Escape and on blur, reopens on focus', async () => {
    const { user, input, onSelect } = setup();
    await openSuggestions(user, input);
    await user.keyboard('{Enter}');
    expect(onSelect).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(input).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    await user.click(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('ignores arrow keys when there are no suggestions', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.keyboard('{ArrowDown}{a}');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses the device location', async () => {
    stubGeolocation(success =>
      success({ coords: { latitude: 12.97161, longitude: 77.59456 } } as GeolocationPosition),
    );
    const { user, onSelect, input } = setup();
    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({ name: 'My location', lat: 12.97, lon: 77.59 }),
    );
    expect(input).toHaveValue('My location (12.97, 77.59)');
  });

  it('explains when location access is denied', async () => {
    stubGeolocation((_ok, fail) =>
      fail?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError),
    );
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Location access denied.');
  });

  it('shows a generic message for unexpected geolocation failures', async () => {
    stubGeolocation(() => {
      throw 'unexpected';
    });
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not get your location.');
  });
});

describe('LocationSearch loading state', () => {
  it('marks the combobox busy while searching', async () => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal('fetch', fetchMock);
    const { user, input } = setup();
    await user.type(input, 'Pun');
    await waitFor(() => expect(input).toHaveAttribute('aria-busy', 'true'));
  });
});
