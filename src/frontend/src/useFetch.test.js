import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import useFetch from './useFetch';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test('refetches only when the request changes across renders', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json([]))));
    const { result, rerender } = renderHook(
        start => useFetch('/api/transactions', { query: { start } }),
        { initialProps: '2026-01-01' }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender('2026-01-01');
    expect(fetch).toHaveBeenCalledTimes(1);

    rerender('2026-02-01');
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith('/api/transactions?start=2026-02-01',
        expect.objectContaining({ method: 'GET', body: undefined }));
});
