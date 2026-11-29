'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocationSuggestions } from '@/hooks/useLocationSuggestions';
import { SEARCH_LIMITS } from '@/lib/constants';
import { getCurrentCoordinates } from '@/lib/geolocation';
import type { GeocodeResult } from '@/lib/schemas';
import { Spinner } from '@/components/ui/Spinner';
import { QuickCityChips } from './QuickCityChips';
import type { SelectedLocation } from './types';

interface LocationSearchProps {
  onSelect: (location: SelectedLocation) => void;
}

const INPUT_ID = 'location-input';
const LISTBOX_ID = 'location-listbox';
const STATUS_ID = 'location-status';
const optionId = (index: number) => `location-option-${index}`;

function describePlace(place: GeocodeResult): string {
  return [place.name, place.admin1, place.country].filter(Boolean).join(', ');
}

/**
 * Location picker: quick-pick chips, an ARIA 1.2 combobox with keyboard
 * navigation (↑ ↓ Enter Escape) and a "use my location" button.
 */
export default function LocationSearch({ onSelect }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedCity, setSelectedCity] = useState('');
  const [geoError, setGeoError] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const { results, isLoading, status, setStatus, search, clear } = useLocationSuggestions();

  const isOpen = isExpanded && results.length > 0;

  useEffect(() => {
    if (activeIndex < 0) return;
    const item = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  const choose = useCallback(
    (location: SelectedLocation, displayText: string, chipName = '') => {
      clear();
      setIsExpanded(false);
      setActiveIndex(-1);
      setQuery(displayText);
      setSelectedCity(chipName);
      setGeoError('');
      onSelect(location);
    },
    [clear, onSelect],
  );

  const choosePlace = (place: GeocodeResult) =>
    choose({ name: place.name, lat: place.latitude, lon: place.longitude }, describePlace(place));

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setSelectedCity('');
    setActiveIndex(-1);
    setIsExpanded(true);
    search(value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsExpanded(false);
      setActiveIndex(-1);
      return;
    }
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsExpanded(true);
      setActiveIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && isOpen && activeIndex >= 0) {
      e.preventDefault();
      choosePlace(results[activeIndex]);
    }
  };

  const handleUseMyLocation = async () => {
    setGeoError('');
    setStatus('Getting your location…');
    try {
      const coords = await getCurrentCoordinates();
      setStatus('Location detected.');
      choose({ name: 'My location', ...coords }, `My location (${coords.lat}, ${coords.lon})`);
    } catch (err) {
      setStatus('');
      setGeoError(err instanceof Error ? err.message : 'Could not get your location.');
    }
  };

  return (
    <div className="space-y-4">
      <QuickCityChips
        selectedName={selectedCity}
        onPick={city => choose(city, city.name, city.name)}
      />

      <div className="relative">
        <label htmlFor={INPUT_ID} className="mb-1.5 block text-sm font-medium">
          Search any city worldwide
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path
                d="M20 20l-3.5-3.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <input
              id={INPUT_ID}
              type="text"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={LISTBOX_ID}
              aria-activedescendant={isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-autocomplete="list"
              aria-describedby={STATUS_ID}
              aria-busy={isLoading}
              value={query}
              maxLength={SEARCH_LIMITS.maxQueryLength}
              onChange={e => handleQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsExpanded(true)}
              onBlur={() => setIsExpanded(false)}
              placeholder="e.g. Mumbai, Dhaka, Lahore…"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-background)] py-3 pl-10 pr-10 text-sm transition-colors placeholder:text-[var(--color-muted)] focus:border-[var(--color-primary)]"
            />
            {isLoading && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]">
                <Spinner className="h-4 w-4" />
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleUseMyLocation}
            aria-label="Use my current location"
            title="Use my location"
            className="shrink-0 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-background)] px-4 py-3 text-sm font-medium hover:bg-[var(--color-border)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              <path
                d="M12 2v3M12 19v3M2 12h3M19 12h3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <p id={STATUS_ID} aria-live="polite" className="sr-only">
          {status}
        </p>

        {geoError && (
          <p role="alert" className="mt-1 text-xs text-[var(--color-danger)]">
            {geoError}
          </p>
        )}

        <ul
          ref={listRef}
          id={LISTBOX_ID}
          role="listbox"
          aria-label="Location suggestions"
          hidden={!isOpen}
          onMouseDown={e => e.preventDefault()}
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-lg"
        >
          {results.map((place, index) => {
            const isActive = index === activeIndex;
            return (
              <li
                key={place.id}
                id={optionId(index)}
                role="option"
                aria-selected={isActive}
                onClick={() => choosePlace(place)}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex cursor-pointer items-center px-4 py-3 text-sm ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                    : 'hover:bg-[var(--color-border)]'
                }`}
              >
                <span className="font-medium">{place.name}</span>
                {(place.admin1 || place.country) && (
                  <span className={`ml-1 text-xs ${isActive ? '' : 'text-[var(--color-muted)]'}`}>
                    {[place.admin1, place.country].filter(Boolean).join(', ')}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
