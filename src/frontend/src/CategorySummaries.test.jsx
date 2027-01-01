import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import TransactionList from './TransactionList';
import TransactionDetail from './TransactionDetail';
import CategorySummaries from './CategorySummaries';
import CategoryDetail from "./CategoryDetail";

afterEach(() => {
    cleanup();
    sessionStorage.clear();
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
    sessionStorage.setItem('lychnos:scroll:/', '240');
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
    expect(sessionStorage.getItem('lychnos:scroll:/')).toBeNull();
});

test('restores each page after drilling down to a transaction and going back', async () => {
    const detail = {
        id: 2, category_budget_id: 42, name: 'Rent', amount: '-1200', sum: '-100',
        start: '2026-01-01', end: '2026-12-31',
        totals: [{ start: '2026-01-01', end: '2026-01-31', spent: '-100', earned: '0' }],
    };
    const txn = { id: 7, attributes: { transactions: [
        { description: 'January rent', amount: '100', category_id: 2, date: '2026-01-15' },
    ] } };
    vi.stubGlobal('fetch', vi.fn(async url => {
        if (url === '/api/transactions/7') return Response.json(txn);
        if (url.startsWith('/api/transactions?')) return Response.json([txn]);
        return Response.json([detail]);
    }));
    vi.stubGlobal('scrollTo', vi.fn());
    render(
        <MemoryRouter>
            <Routes>
                <Route path="/" element={<CategorySummaries />} />
                <Route path="/categorydetail/:categoryId" element={<CategoryDetail />} />
                <Route path="/txns/:categoryID" element={<TransactionList />} />
                <Route path="/txn/:txnID" element={<TransactionDetail />} />
            </Routes>
        </MemoryRouter>
    );
    for (const [name, position] of [['Rent', 240], ['January', 120], ['January rent', 360]]) {
        vi.stubGlobal('scrollY', position);
        fireEvent.click(await screen.findByRole('link', { name }));
    }
    await screen.findByText('January rent');
    expect(window.scrollTo).not.toHaveBeenCalled();
    for (const name of ['January rent', 'January', 'Rent']) {
        fireEvent.click(screen.getByRole('button', { name: 'back' }));
        await screen.findByRole('link', { name });
    }
    expect(window.scrollTo.mock.calls).toEqual([[0, 360], [0, 120], [0, 240]]);
    expect(sessionStorage.length).toBe(0);
});
