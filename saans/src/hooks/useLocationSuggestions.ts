'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPlaces } from '@/lib/apiClient';
import { SEARCH_LIMITS, UI_TIMINGS } from '@/lib/constants';
import type { GeocodeResult } from '@/lib/schemas';
import { useDebouncedCallback } from './useDebouncedCallback';

/**
 * Debounced, abortable place search for the location combobox.
 * `search` is called from the input's change handler (not from an effect),
 * and every new search cancels the previous network request.
 */
export function useLocationSuggestions() {
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const fetchSuggestions = useCallback(async (query: string) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsLoading(true);

    try {
      const places = await searchPlaces(query, controller.signal);
      if (controller.signal.aborted) return;
      setResults(places);
      setStatus(
        places.length > 0 ? `${places.length} suggestions available.` : 'No results found.',
      );
    } catch {
      if (controller.signal.aborted) return;
      setResults([]);
      setStatus('Location search is unavailable. Try a quick-pick city.');
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, []);

  const { debounced, cancel } = useDebouncedCallback(fetchSuggestions, UI_TIMINGS.searchDebounceMs);

  const clear = useCallback(() => {
    cancel();
    controllerRef.current?.abort();
    setResults([]);
    setIsLoading(false);
  }, [cancel]);

  const search = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (trimmed.length < SEARCH_LIMITS.minQueryLength) {
        clear();
        return;
      }
      debounced(trimmed);
    },
    [clear, debounced],
  );

  return { results, isLoading, status, setStatus, search, clear };
}
