import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import EditBudgetForm from './EditBudgetForm';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function renderBudget() {
    vi.stubGlobal('fetch', vi.fn());
    render(<EditBudgetForm categories={[{ id: 1, name: 'Rent' }, { id: 2, name: 'Pay' }]}
        seed={{ 1: '-1000', 2: '2000' }} />);
    return {
        rent: screen.getByLabelText('Rent amount'),
        pay: screen.getByLabelText('Pay amount'),
        save: screen.getByRole('button', { name: /Save/ }),
    };
}

test('blocks invalid amounts and retains both edits through correction and retry', async () => {
    const { rent, pay, save } = renderBudget();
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
            { category: 1, amount: '-990.50' }, { category: 2, amount: '+2500.75' },
        ]);
        expect(rent.value).toBe('-990.50');
        expect(save.disabled).toBe(false);
    }
});

test('unchecked categories are omitted even with an unfinished edit', async () => {
    const { rent, save } = renderBudget();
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
    const { rent, save } = renderBudget();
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
