import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useLatestRequest } from '@/hooks/useLatestRequest';
import { ApiError } from '@/lib/apiClient';

type Resolver = { resolve: (v: string) => void; reject: (e: unknown) => void; signal: AbortSignal };

function controllableRequest() {
  const calls: Resolver[] = [];
  const request = vi.fn(
    (signal: AbortSignal, _id: string) =>
      new Promise<string>((resolve, reject) => calls.push({ resolve, reject, signal })),
  );
  return { request, calls };
}

describe('useLatestRequest', () => {
  it('tracks loading, data and errors', async () => {
    const { request, calls } = controllableRequest();
    const { result } = renderHook(() => useLatestRequest(request, 'fallback'));

    act(() => void result.current.run('a'));
    expect(result.current.isLoading).toBe(true);

    await act(async () => calls[0].resolve('A'));
    expect(result.current).toMatchObject({ data: 'A', isLoading: false, error: '' });

    act(() => void result.current.run('b'));
    await act(async () => calls[1].reject(new ApiError('Server says no', 500)));
    expect(result.current).toMatchObject({ data: null, isLoading: false, error: 'Server says no' });

    act(() => void result.current.run('c'));
    await act(async () => calls[2].reject(new TypeError('Failed to fetch')));
    expect(result.current.error).toBe('fallback');
  });

  it('ignores stale responses when a newer request starts', async () => {
    const { request, calls } = controllableRequest();
    const { result } = renderHook(() => useLatestRequest(request, 'fallback'));

    act(() => void result.current.run('slow'));
    act(() => void result.current.run('fast'));
    expect(calls[0].signal.aborted).toBe(true);

    await act(async () => calls[1].resolve('FAST'));
    await act(async () => calls[0].resolve('SLOW'));
    await act(async () => calls[0].reject(new Error('aborted')));
    expect(result.current.data).toBe('FAST');
  });

  it('ignores errors from aborted requests', async () => {
    const { request, calls } = controllableRequest();
    const { result } = renderHook(() => useLatestRequest(request, 'fallback'));
    act(() => void result.current.run('x'));
    act(() => result.current.reset());
    await act(async () => calls[0].reject(new Error('AbortError')));
    expect(result.current).toMatchObject({ data: null, error: '', isLoading: false });
  });

  it('aborts in-flight requests on unmount', async () => {
    const { request, calls } = controllableRequest();
    const { result, unmount } = renderHook(() => useLatestRequest(request, 'fallback'));
    act(() => void result.current.run('x'));
    unmount();
    await waitFor(() => expect(calls[0].signal.aborted).toBe(true));
  });
});
