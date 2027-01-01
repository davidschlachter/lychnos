import { expect, test } from 'vitest';
import {
    budgetProgress, budgetTotals, createBudget, dailyBalance,
    monthlyBudget, monthlyRemaining, sortSummaries,
} from './budget';

test('totals exclude disabled rows and flag incomplete enabled amounts', () => {
    const { categoryIds, budget } = createBudget(
        [{ id: '1', name: 'Pay' }, { id: '2', name: 'Rent' }, { id: '3', name: 'Food' }],
        [{ categoryId: '1', amount: '1000.25' }, { categoryId: '2', amount: '-600' }]
    );
    expect(budgetTotals(categoryIds, budget)).toMatchObject({ income: '1000.25', expenses: '-600.00', net: '400.25' });
    expect(monthlyBudget(budget['2'])).toBe(-50);
    const editing = { ...budget, 3: { enabled: true, amount: '-' } };
    expect(budgetTotals(categoryIds, editing).invalid).toEqual(new Set(['3']));
});

test('monthly balance uses the full remainder during the final month', () => {
    expect(monthlyRemaining(-1200, -300, 50).value).toBe(150);
    expect(monthlyRemaining(-1200, -300, 98).value).toBe(900);
    expect(monthlyRemaining(-1200, -1300, 100)).toMatchObject({ value: -100, overspent: true });
    expect(monthlyRemaining(1200, 1400, 98).reachedIncomeGoal).toBe(true);
});

test('expense warnings allow one month ahead and distinguish income', () => {
    expect(dailyBalance(-700, -1200, 50)).toEqual({ ahead: true, status: 'caution', difference: 100 });
    expect(dailyBalance(-701, -1200, 50).status).toBe('danger');
    expect(dailyBalance(701, 1200, 50).status).toBe('exceeded');
    expect(budgetProgress(-1200, -701, 50).status).toBe('caution');
    expect(budgetProgress(-1200, -1300, 50)).toMatchObject({ width: 100, status: 'danger' });
    expect(budgetProgress(0, 0, 50).width).toBe(0);
});

test('orders summaries without changing the input', () => {
    const rows = Object.freeze([{ amount: 20, sum: 10 }, { amount: -10, sum: -30 }]);
    expect(sortSummaries(rows)).toEqual([rows[1], rows[0]]);
});

test('fractional balances determine status before display rounding', () => {
    expect(monthlyRemaining(100, 99.75, 100)).toMatchObject({ value: 0.25, reachedIncomeGoal: false });
    expect(monthlyRemaining(-100, -110.25, 100)).toMatchObject({ value: -10.25, overspent: true });
    expect(dailyBalance(-99.75, -100, 100).difference).toBe(0.25);
});
