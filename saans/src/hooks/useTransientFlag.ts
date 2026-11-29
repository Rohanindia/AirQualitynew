'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { UI_TIMINGS } from '@/lib/constants';

/**
 * A boolean that turns itself off after `durationMs` — for short-lived
 * confirmations such as "Copied!". The timer is cleared on unmount.
 * @returns `[isOn, trigger]`
 */
export function useTransientFlag(durationMs: number = UI_TIMINGS.feedbackResetMs) {
  const [isOn, setIsOn] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const trigger = useCallback(() => {
    clearTimeout(timerRef.current);
    setIsOn(true);
    timerRef.current = setTimeout(() => setIsOn(false), durationMs);
  }, [durationMs]);

  return [isOn, trigger] as const;
}
