import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import CategorySummaries from './CategorySummaries';
import CategoryDetail from "./CategoryDetail";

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
    expect(fetch).toHaveBeenCalledWith('/api/reports/categorysummary/', expect.objectContaining({ method: 'GET' }));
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

test('switches category requests and restores scroll only on returning to the summary', async () => {
    const detail = {
        id: 2, name: 'Rent', amount: '-1200', sum: '0', totals: [],
        start: '2026-01-01', end: '2027-01-01',
    };
    vi.stubGlobal('scrollTo', vi.fn());
    sessionStorage.setItem('scrollPosition', '240');
    vi.stubGlobal('fetch', vi.fn()
        .mockImplementationOnce(() => new Promise(() => {}))
        .mockResolvedValueOnce(Response.json([detail]))
        .mockResolvedValueOnce(Response.json([])));
    render(
        <MemoryRouter initialEntries={['/categorydetail/1']}>
            <Link to="/categorydetail/2">Next category</Link>
            <Link to="/">Summary</Link>
            <Routes>
                <Route path="/categorydetail/:categoryId" element={<CategoryDetail />} />
                <Route path="/" element={<CategorySummaries />} />
            </Routes>
        </MemoryRouter>
    );
    expect(fetch.mock.calls[0][0]).toBe('/api/reports/categorysummary/1');
    fireEvent.click(screen.getByText('Next category'));
    await screen.findByText('Rent');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    expect(fetch.mock.calls[1][0]).toBe('/api/reports/categorysummary/2');
    expect(window.scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Summary'));
    await screen.findByText('create a budget for this year');
    expect(window.scrollTo).toHaveBeenCalledWith(0, 240);
    expect(sessionStorage.getItem('scrollPosition')).toBeNull();
});
