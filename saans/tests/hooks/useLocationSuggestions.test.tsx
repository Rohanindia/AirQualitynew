import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocationSuggestions } from '@/hooks/useLocationSuggestions';
import { jsonResponse } from '../helpers/fixtures';

const fetchMock = vi.fn<typeof fetch>();
const place = { id: 1, name: 'Mumbai', latitude: 19.07, longitude: 72.87, country: 'India' };

async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(400);
  });
}

describe('useLocationSuggestions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.useRealTimers());

  it('debounces, fetches and announces results', async () => {
    fetchMock.mockResolvedValue(jsonResponse([place]));
    const { result } = renderHook(() => useLocationSuggestions());
    act(() => result.current.search('Mu'));
    act(() => result.current.search('Mum'));
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.results).toEqual([place]);
    expect(result.current.status).toBe('1 suggestions available.');
    expect(result.current.isLoading).toBe(false);
  });

  it('announces when nothing matches', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    const { result } = renderHook(() => useLocationSuggestions());
    act(() => result.current.search('Zzz'));
    await flush();
    expect(result.current.status).toBe('No results found.');
  });

  it('reports failures', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'down' }, 502));
    const { result } = renderHook(() => useLocationSuggestions());
    act(() => result.current.search('Pune'));
    await flush();
    expect(result.current.results).toEqual([]);
    expect(result.current.status).toContain('unavailable');
  });

  it('clears for short queries and cancels in-flight requests', async () => {
    let rejectFetch: (e: unknown) => void = () => {};
    fetchMock.mockImplementation(() => new Promise((_r, reject) => (rejectFetch = reject)));
    const { result } = renderHook(() => useLocationSuggestions());
    act(() => result.current.search('Delhi'));
    await flush();
    expect(result.current.isLoading).toBe(true);

    act(() => result.current.search('D'));
    await act(async () => rejectFetch(new DOMException('aborted', 'AbortError')));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.results).toEqual([]);
  });

  it('ignores a superseded response', async () => {
    const resolvers: Array<(r: Response) => void> = [];
    fetchMock.mockImplementation(() => new Promise(resolve => resolvers.push(resolve)));
    const { result } = renderHook(() => useLocationSuggestions());
    act(() => result.current.search('Pune'));
    await flush();
    act(() => result.current.search('Patna'));
    await flush();
    await act(async () => resolvers[1](jsonResponse([{ ...place, id: 2, name: 'Patna' }])));
    await act(async () => resolvers[0](jsonResponse([{ ...place, id: 3, name: 'Pune' }])));
    expect(result.current.results.map(p => p.name)).toEqual(['Patna']);
  });
});
