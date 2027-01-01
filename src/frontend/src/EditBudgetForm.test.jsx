import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import EditBudget from './EditBudget';
import * as budget from './budget';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

async function renderBudget() {
    vi.stubGlobal('fetch', vi.fn());
    fetch.mockResolvedValueOnce(Response.json([{ id: 1, name: 'Rent' }, { id: 2, name: 'Pay' }, { id: 3, name: 'Food' }]))
        .mockResolvedValueOnce(Response.json([{ category: 1, amount: '-1000' }, { category: 2, amount: '2000' }]));
    render(<MemoryRouter><EditBudget /></MemoryRouter>);
    await screen.findByLabelText('Rent amount');
    fetch.mockClear();
    return {
        rent: screen.getByLabelText('Rent amount'),
        pay: screen.getByLabelText('Pay amount'),
        save: screen.getByRole('button', { name: /Save/ }),
    };
}

test('blocks invalid amounts and retains both edits through correction and retry', async () => {
    const { rent, pay, save } = await renderBudget();
    expect(save.form).toBeTruthy();
    fireEvent.change(pay, { target: { value: '+2500.75' } });
    for (const value of ['', '-', '1.2.3', '1e3', '12abc']) {
        fireEvent.change(rent, { target: { value } });
        fireEvent.click(save);
        expect(fetch).not.toHaveBeenCalled();
        expect(rent.getAttribute('aria-invalid')).toBe('true');
        expect(rent.value).toBe(value);
        expect(pay.value).toBe('+2500.75');
    }
    fetch.mockResolvedValueOnce(new Response('', { status: 400 }))
        .mockRejectedValueOnce(new Error('offline'));
    fireEvent.change(rent, { target: { value: '-990.50' } });
    for (let attempt = 1; attempt <= 2; attempt++) {
        fireEvent.click(save);
        await screen.findByRole('alert');
        expect(fetch).toHaveBeenCalledTimes(attempt);
        expect(JSON.parse(fetch.mock.calls[attempt - 1][1].body)).toEqual([
            { category: 2, amount: '+2500.75' }, { category: 1, amount: '-990.50' },
        ]);
        expect(rent.value).toBe('-990.50');
        expect(save.disabled).toBe(false);
    }
});

test('unchecked categories are omitted even with an unfinished edit', async () => {
    const { rent, save } = await renderBudget();
    fireEvent.change(rent, { target: { value: '-' } });
    fireEvent.click(screen.getByLabelText('Rent'));
    fetch.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(save);
    await screen.findByRole('alert');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual([{ category: 2, amount: '2000' }]);
    fireEvent.click(screen.getByLabelText('Rent'));
    expect(rent.value).toBe('-');
});

test('unchecking removes amounts from totals and allows clearing the entire budget', async () => {
    const { rent, save } = await renderBudget();
    fireEvent.click(screen.getByLabelText('Rent'));
    expect(rent.value).toBe('');
    expect(screen.getByText(/Net: \$2000\.00/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Pay'));
    expect(screen.getByText(/Net: \$0\.00/)).toBeTruthy();
    fetch.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(save);
    await screen.findByRole('alert');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual([{ category: expect.any(Number), amount: '0' }]);
    fireEvent.click(screen.getByLabelText('Rent'));
    expect(rent.value).toBe('-1000');
});

test('newly enabled categories drive both totals and submitted amounts', async () => {
    const { save } = await renderBudget();
    const food = screen.getByLabelText('Food amount');
    expect(food.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Food'));
    fireEvent.change(food, { target: { value: '-120.50' } });
    expect(screen.getByText(/Net: \$879\.50/)).toBeTruthy();
    fetch.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(save);
    await screen.findByRole('alert');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toContainEqual({ category: 3, amount: '-120.50' });
});

test('starts both budget requests before either resolves', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<MemoryRouter><EditBudget /></MemoryRouter>);
    expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual([
        '/api/categories/', '/api/categorybudgets/',
    ]);
});

test('a failed HTTP response stops the other budget request and reports an error', async () => {
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json([], { status: 503 }))
        .mockImplementationOnce(() => new Promise(() => {})));
    render(<MemoryRouter><EditBudget /></MemoryRouter>);
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load');
    expect(fetch.mock.calls[1][1].signal.aborted).toBe(true);
});

test('keeps alphabetical order and edits the correct category for sparse IDs', async () => {
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json([{ id: 7, name: 'Rent' }, { id: 91, name: 'Food' }]))
        .mockResolvedValueOnce(Response.json([{ category: 91, amount: '-80' }, { category: 7, amount: '-500' }])));
    render(<MemoryRouter><EditBudget /></MemoryRouter>);
    const food = await screen.findByLabelText('Food amount');
    expect(screen.getAllByRole('textbox').map(input => input.value)).toEqual(['-80', '-500']);
    fireEvent.change(food, { target: { value: '-95' } });
    expect(screen.getByLabelText('Rent amount').value).toBe('-500');
    expect(screen.getByText(/Net: \$-595\.00/)).toBeTruthy();
});

test('editing an amount only renders the edited row and updates totals', async () => {
    const { rent } = await renderBudget();
    // Each valid row calculates its monthly amount during render.
    const monthly = vi.spyOn(budget, 'monthlyBudget');
    fireEvent.change(rent, { target: { value: '-900' } });
    expect(monthly.mock.calls.map(([row]) => row.name)).toEqual(['Rent']);
    expect(screen.getByText(/Net: \$1100\.00/)).toBeTruthy();
});
