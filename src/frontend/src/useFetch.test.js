import { transactions } from './api';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import useFetch from './useFetch';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test('refetches only when the request changes across renders', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([]))));
    const { result, rerender } = renderHook(
        start => useFetch(transactions({ start })),
        { initialProps: '2026-01-01' }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender('2026-01-01');
    expect(fetch).toHaveBeenCalledTimes(1);

    rerender('2026-02-01');
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith('/api/transactions?start=2026-02-01',
        expect.objectContaining({ method: 'GET' }));
});

test.each(['success', 'failure'])('ignores a late %s while parsing a superseded response', async outcome => {
    const pending = Promise.withResolvers();
    const json = vi.fn(() => pending.promise);
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce({ ok: true, json })
        .mockResolvedValueOnce(Response.json('current')));
    const { result, rerender } = renderHook(url => useFetch({ url }), { initialProps: '/old' });
    await waitFor(() => expect(json).toHaveBeenCalled());
    rerender('/new');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.response).toBe('current'));

    await act(async () => {
        if (outcome === 'success') pending.resolve('stale');
        else pending.reject(new Error('stale'));
    });
    expect(result.current).toEqual({ response: 'current', loading: false, error: false });
});

test('hides the previous result immediately and aborts on unmount', async () => {
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json('old'))
        .mockImplementationOnce(() => new Promise(() => {})));
    const { result, rerender, unmount } = renderHook(url => useFetch({ url }), { initialProps: '/old' });
    await waitFor(() => expect(result.current.response).toBe('old'));
    rerender('/new');
    expect(result.current).toEqual({ response: null, loading: true, error: false });
    const { signal } = fetch.mock.calls[1][1];
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
});
