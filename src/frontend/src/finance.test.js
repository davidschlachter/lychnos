import { expect, test } from 'vitest';
import { financialOverview, formatDollars } from './finance';

const today = new Date(2026, 5, 1);
const data = {
    netWorth: 0, incomeThreeMonths: 100, expensesThreeMonths: -75,
    incomeTwelveMonths: 2000, expensesTwelveMonths: -1000,
};

test('computes savings and projects retirement from the supplied year', () => {
    const result = financialOverview(data, today);
    expect(result.quarter).toEqual({ income: 100, spent: 75, saved: 25, rate: 25 });
    expect(result.year.rate).toBe(50);
    expect(formatDollars(result.retirementTarget)).toBe('25,000');
    expect(result.years).toBe(17);
    expect(result.retirementYear).toBe(2043);
});

test('handles zero income, unreachable projections and goals already met', () => {
    const result = financialOverview({ ...data, incomeTwelveMonths: 0 }, today);
    expect(result.year.rate).toBeNull();
    expect(result.retirementYear).toBeNull();
    expect(financialOverview({ ...data, netWorth: 30000 }, today).years).toBe(0);
});
