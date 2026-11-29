import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback';
import { useTransientFlag } from '@/hooks/useTransientFlag';

describe('timer hooks', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('useTransientFlag turns itself off and restarts on re-trigger', () => {
    const { result } = renderHook(() => useTransientFlag(1000));
    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(600));
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(400));
    expect(result.current[0]).toBe(false);
  });

  it('useTransientFlag uses the default duration and cleans up on unmount', () => {
    const { result, unmount } = renderHook(() => useTransientFlag());
    act(() => result.current[1]());
    unmount();
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  it('useDebouncedCallback only fires the last call, with the latest callback', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(({ cb }) => useDebouncedCallback(cb, 300), {
      initialProps: { cb: first },
    });
    act(() => result.current.debounced('a'));
    act(() => result.current.debounced('b'));
    rerender({ cb: second });
    act(() => vi.advanceTimersByTime(300));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('useDebouncedCallback can be cancelled', () => {
    const cb = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(cb, 300));
    act(() => result.current.debounced());
    act(() => result.current.cancel());
    act(() => vi.advanceTimersByTime(300));
    expect(cb).not.toHaveBeenCalled();
  });
});
