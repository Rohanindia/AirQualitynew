'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/apiClient';

/** Request lifecycle state. */
export interface RequestState<T> {
  data: T | null;
  error: string;
  isLoading: boolean;
}

const IDLE = { data: null, error: '', isLoading: false } as const;

/**
 * Runs an async request where only the latest call matters. Starting a new
 * call aborts the previous one, so a slow earlier response can never
 * overwrite newer data. In-flight requests are aborted on unmount.
 *
 * @param request - Function receiving an AbortSignal plus call arguments
 * @param fallbackError - Message shown when the error has no safe message
 */
export function useLatestRequest<TArgs extends unknown[], TResult>(
  request: (signal: AbortSignal, ...args: TArgs) => Promise<TResult>,
  fallbackError: string,
) {
  const [state, setState] = useState<RequestState<TResult>>(IDLE);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(
    async (...args: TArgs): Promise<void> => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setState(prev => ({ ...prev, error: '', isLoading: true }));

      try {
        const data = await request(controller.signal, ...args);
        if (!controller.signal.aborted) setState({ data, error: '', isLoading: false });
      } catch (err) {
        if (!controller.signal.aborted) {
          setState({ data: null, error: toUserMessage(err, fallbackError), isLoading: false });
        }
      }
    },
    [request, fallbackError],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setState(IDLE);
  }, []);

  return { ...state, run, reset };
}
