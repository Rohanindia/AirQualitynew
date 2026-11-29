'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadCheckedActions, saveCheckedActions } from '@/lib/storage';

/**
 * Tracks which plan actions the user has marked as done, persisted to
 * localStorage. Storage is read once (not once per card), and `toggle` is
 * stable so memoised cards do not re-render when another card changes.
 */
export function useCheckedActions() {
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set(loadCheckedActions()));

  useEffect(() => {
    saveCheckedActions([...checked]);
  }, [checked]);

  const toggle = useCallback((id: string) => {
    setChecked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return { checked, toggle };
}
