import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import CategorySummaries from './CategorySummaries';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function renderSummaries(response) {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    render(
        <MemoryRouter basename="/app" initialEntries={['/app/']}>
            <CategorySummaries />
        </MemoryRouter>
    );
    expect(fetch).toHaveBeenCalledWith('/api/reports/categorysummary/');
}

test('offers to create a budget when there is no current budget', async () => {
    renderSummaries(Response.json([]));

    const link = await screen.findByRole('link', { name: 'create a budget for this year' });
    expect(link.getAttribute('href')).toBe('/app/budget/');
    expect(screen.queryByText(/Error:/)).toBeNull();
});

test('links a category to its summary details', async () => {
    renderSummaries(Response.json([{
        category_budget_id: 42,
        name: 'Groceries',
        amount: '-500',
        sum: '-100',
        start: '2026-01-01',
        end: '2027-01-01',
    }]));

    const category = await screen.findByText('Groceries');
    expect(category.closest('a').getAttribute('href')).toBe('/app/categorydetail/42');
});

test('shows the API error when fetching summaries fails', async () => {
    renderSummaries(new Response('Service unavailable', { status: 503 }));

    expect(await screen.findByText(/Error: Status 503.*Service unavailable/)).toBeTruthy();
    expect(screen.queryByText('create a budget for this year')).toBeNull();
});
