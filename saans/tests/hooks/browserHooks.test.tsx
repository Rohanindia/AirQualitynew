import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { useCanShare } from '@/hooks/useCanShare';
import { useCheckedActions } from '@/hooks/useCheckedActions';
import { loadCheckedActions, saveCheckedActions } from '@/lib/storage';

describe('useCheckedActions', () => {
  it('loads once from storage and persists toggles', () => {
    saveCheckedActions(['a']);
    const { result } = renderHook(() => useCheckedActions());
    expect(result.current.checked.has('a')).toBe(true);

    act(() => result.current.toggle('b'));
    act(() => result.current.toggle('a'));
    expect([...result.current.checked]).toEqual(['b']);
    expect(loadCheckedActions()).toEqual(['b']);
  });
});

describe('useCanShare', () => {
  function Probe() {
    return <span>{String(useCanShare())}</span>;
  }

  it('reflects Web Share API support on the client', () => {
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn() });
    expect(renderHook(() => useCanShare()).result.current).toBe(true);
    vi.stubGlobal('navigator', { ...navigator, share: undefined });
    expect(renderHook(() => useCanShare()).result.current).toBe(false);
  });

  it('is false during server rendering (no hydration mismatch)', () => {
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn() });
    expect(renderToString(<Probe />)).toContain('false');
  });
});
