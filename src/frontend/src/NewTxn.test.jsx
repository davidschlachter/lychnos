import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import NewTxn from './NewTxn';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test('both account inputs use the same account request and balance labels', async () => {
    const accounts = '/api/accounts/?type=asset&type=revenue&type=expense';
    vi.stubGlobal('fetch', vi.fn(async url => Response.json(url === accounts ? [
        { attributes: { name: 'Checking', type: 'asset', current_balance: '42.50' } },
        { attributes: { name: 'Checking', type: 'expense' } },
    ] : [])));
    render(<MemoryRouter><NewTxn /></MemoryRouter>);
    for (const name of [/Source account/, /Destination account/]) {
        const input = await screen.findByRole('combobox', { name });
        fireEvent.focus(input);
        expect((await screen.findByRole('option')).textContent).toBe('Checking ($42.50)');
        fireEvent.blur(input);
    }
    expect(fetch.mock.calls.filter(([url]) => url === accounts)).toHaveLength(1);
});
