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

test('blocks submission while loading accounts and validates trimmed form values', async () => {
    const pending = Promise.withResolvers();
    vi.stubGlobal('fetch', vi.fn(url => url.startsWith('/api/accounts/')
        ? pending.promise : Promise.resolve(Response.json([]))));
    render(<MemoryRouter><NewTxn /></MemoryRouter>);
    const save = screen.getByRole('button', { name: /Save/ });
    const form = save.form;
    expect(save.disabled).toBe(true);
    expect(fireEvent.submit(form)).toBe(false);
    pending.resolve(Response.json([
        { attributes: { name: 'Checking', type: 'asset', current_balance: '42.50' } },
    ]));
    const source = await screen.findByRole('combobox', { name: /Source account/ });
    expect(save.disabled).toBe(false);
    const enter = (name, value) => fireEvent.change(form.elements.namedItem(name), { target: { value } });
    function blocked(message) {
        expect(fireEvent.submit(form)).toBe(false);
        expect(screen.getByRole('alert').textContent).toMatch(message);
        expect(save.disabled).toBe(false);
    }
    enter('description', '   ');
    blocked(/description/);
    enter('description', 'Lunch');
    enter('source_name', 'Checking');
    enter('destination_name', '   ');
    blocked(/both accounts/);
    enter('destination_name', ' Checking ');
    blocked(/different/);
    enter('source_name', 'Unknown');
    enter('destination_name', 'New cafe');
    blocked(/asset/);
    enter('source_name', 'Checking');
    expect(source.value).toBe('Checking');
    const destination = form.elements.namedItem('destination_name');
    fireEvent.keyDown(destination, { key: 'Enter' });
    fireEvent.blur(destination);
    expect(destination.value).toBe('New cafe');
    for (const amount of ['0', '-0,00', '.', '1.2.3', '1,2.3', '1,,2', '12abc']) {
        enter('amount', amount);
        blocked(/nonzero/);
    }
    enter('amount', '12,50');
    expect(fireEvent.submit(form)).toBe(true);
    expect(save.disabled).toBe(true);
});

test('allows manual account entry when the account lookup fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<MemoryRouter><NewTxn /></MemoryRouter>);
    const save = screen.getByRole('button', { name: /Save/ });
    await screen.findByRole('textbox', { name: /Category/ });
    const form = save.form;
    for (const [name, value] of Object.entries({
        description: 'Pay', source_name: 'Employer', destination_name: 'Savings', amount: '10.50',
    })) {
        fireEvent.change(form.elements.namedItem(name), { target: { value } });
    }
    expect(fireEvent.submit(form)).toBe(true);
});

test('matches only a complete, selectable category on description blur and respects manual choices', async () => {
    vi.stubGlobal('fetch', vi.fn(async url => Response.json(url === '/api/categories/' ? [
        { id: 1, name: 'Groceries' }, { id: 2, name: 'Rent' }, { id: 3, name: 'Hidden', ignore: true },
    ] : [])));
    render(<MemoryRouter><NewTxn /></MemoryRouter>);
    const category = await screen.findByRole('combobox', { name: /Category/ });
    const description = screen.getByLabelText(/Description/);
    for (const value of ['Groc', 'Hidden', '   ']) {
        fireEvent.change(description, { target: { value } });
        fireEvent.blur(description);
        expect(category.value).toBe('');
    }
    fireEvent.change(description, { target: { value: '  gRoCeRiEs  ' } });
    expect(category.value).toBe('');
    fireEvent.blur(description);
    expect(category.value).toBe('Groceries');
    expect(new FormData(category.form).get('category_name')).toBe('Groceries');

    fireEvent.focus(category);
    fireEvent.click(await screen.findByRole('option', { name: 'Rent' }));
    fireEvent.blur(description);
    expect(category.value).toBe('Rent');

    fireEvent.change(category, { target: { value: '' } });
    expect(category.value).toBe('');
    fireEvent.blur(description);
    expect(category.value).toBe('Groceries');
});

test('matches a description blurred before categories finish loading', async () => {
    const pending = Promise.withResolvers();
    vi.stubGlobal('fetch', vi.fn(url => url === '/api/categories/'
        ? pending.promise : Promise.resolve(Response.json([]))));
    render(<MemoryRouter><NewTxn /></MemoryRouter>);
    const description = screen.getByLabelText(/Description/);
    fireEvent.change(description, { target: { value: 'rent' } });
    fireEvent.blur(description);
    pending.resolve(Response.json([{ id: 1, name: 'Rent' }]));
    const category = await screen.findByRole('combobox', { name: /Category/ });
    expect(category.value).toBe('Rent');
});
