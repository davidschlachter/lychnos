import { afterEach, expect, test, vi } from 'vitest';
import * as api from './api';

afterEach(() => vi.unstubAllGlobals());

test('encodes query values and detail IDs without adding parameters or path segments', () => {
    const range = { start: '2026-01-01&extra=true', end: '2026-02-01' };
    expect(api.transactions(range).url).toBe('/api/transactions?start=2026-01-01%26extra%3Dtrue&end=2026-02-01');
    expect(api.transaction('1/2').url).toBe('/api/transactions/1%2F2');
    expect(api.categoryDetail('1?x').url).toBe('/api/reports/categorysummary/1%3Fx');
});

test('reports API errors before attempting normalization', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'Unavailable' })));
    await expect(api.get(api.categories)).rejects.toThrow('Unavailable');
});

test('posts JSON and accepts the empty budget creation response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 201 })));
    const entries = [{ category: 10, amount: '-99.50' }];
    await api.saveBudget(entries);
    expect(fetch).toHaveBeenCalledWith('/api/categorybudgets/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entries),
    });
});

test('does not treat a redirected HTML page as a successful save', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html></html>')));
    await expect(api.saveBudget([])).rejects.toThrow('Unexpected status 200');
});
