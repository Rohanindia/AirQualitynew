'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getClientSnapshot = () => typeof navigator.share === 'function';
const getServerSnapshot = () => false;

/**
 * Whether the Web Share API is available. Uses `useSyncExternalStore` so the
 * server render and the first client render agree (no hydration mismatch).
 */
export function useCanShare(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
