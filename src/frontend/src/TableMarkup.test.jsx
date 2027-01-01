import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import BigPicture from './BigPicture';
import TransactionList from './TransactionList';

afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
});

test('transaction links belong to cells inside table rows', async () => {
    const transaction = { description: 'Lunch', amount: '15', date: '2026-01-01' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([
        { id: 12, attributes: { transactions: [transaction] } },
    ])));
    render(<MemoryRouter><TransactionList /></MemoryRouter>);
    const link = await screen.findByRole('link', { name: 'Lunch' });
    expect(link.matches('tbody > tr > td > a')).toBe(true);
    expect(link.getAttribute('href')).toBe('/txn/12');
});

test('the global transaction list neither restores nor saves scroll positions', async () => {
    const key = 'lychnos:scroll:/txns';
    sessionStorage.setItem(key, '120');
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal('scrollY', 350);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([
        { id: 12, attributes: { transactions: [{ description: 'Lunch', amount: '15', date: '2026-01-01' }] } },
    ])));
    render(
        <MemoryRouter initialEntries={['/txns']}>
            <Routes>
                <Route path="/txns" element={<TransactionList />} />
                <Route path="/txn/:txnID" element={<div>Details</div>} />
            </Routes>
        </MemoryRouter>
    );
    const link = await screen.findByRole('link', { name: 'Lunch' });
    expect(window.scrollTo).not.toHaveBeenCalled();
    sessionStorage.removeItem(key);
    fireEvent.click(link);
    expect(sessionStorage.getItem(key)).toBeNull();
});

test('Big Picture groups each period in a table body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
        net_worth: 1000, income_three_months: 500, expenses_three_months: -250,
        income_twelve_months: 2000, expenses_twelve_months: -1000,
    })));
    render(<MemoryRouter><BigPicture /></MemoryRouter>);
    const tables = await screen.findAllByRole('table');
    expect(tables).toHaveLength(2);
    for (const table of tables) {
        expect(table.querySelectorAll('tbody > tr')).toHaveLength(3);
    }
});

test('a category filter can match a later transaction split', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([
        { id: 12, attributes: { transactions: [
            { description: 'Rent', amount: '500', date: '2026-01-01', category_id: 1 },
            { description: 'Food', amount: '20', date: '2026-01-01', category_id: 2 },
        ] } },
    ])));
    render(
        <MemoryRouter initialEntries={['/txns/2']}>
            <Routes><Route path="/txns/:categoryID" element={<TransactionList />} /></Routes>
        </MemoryRouter>
    );
    expect((await screen.findByText('Food')).getAttribute('href')).toBe('/txn/12');
    expect(screen.queryByText('Rent')).toBeNull();
});
