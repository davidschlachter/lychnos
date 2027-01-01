import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import CategoryDetail from './CategoryDetail';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test('balances use the report sum even when monthly rows round down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([{
        id: 1, name: 'Food', amount: '-100', sum: '-20.8',
        start: '2020-01-01', end: '2020-02-29',
        totals: [
            { start: '2020-01-01', end: '2020-01-31', earned: 0, spent: '-10.4' },
            { start: '2020-02-01', end: '2020-02-29', earned: 0, spent: '-10.4' },
        ],
    }])));
    render(
        <MemoryRouter initialEntries={['/categorydetail/1']}>
            <Routes><Route path="/categorydetail/:categoryId" element={<CategoryDetail />} /></Routes>
        </MemoryRouter>
    );
    const summary = await screen.findByText(/Spent so far: -21/);
    expect(summary.textContent.replace(/ +/g, ' ')).toContain('Left per month: 79; Left today: 79');
    expect(screen.getAllByText('-10')).toHaveLength(2);
});
