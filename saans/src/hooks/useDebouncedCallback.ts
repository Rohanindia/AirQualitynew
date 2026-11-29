'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns a debounced version of `callback` plus a `cancel` function.
 * Pending calls are cancelled on unmount. The latest `callback` is always
 * used, so callers do not need to memoise it.
 */
export function useDebouncedCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delayMs: number,
) {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const cancel = useCallback(() => clearTimeout(timerRef.current), []);

  const debounced = useCallback(
    (...args: TArgs) => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => callbackRef.current(...args), delayMs);
    },
    [delayMs],
  );

  return { debounced, cancel };
}
