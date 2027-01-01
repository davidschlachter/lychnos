import { expect, test } from 'vitest';
import { categoryBudgets, categoryDetail, transactionSplits, transactions } from './apiResponses';

test('list and detail views share flat split records and string IDs', () => {
    const group = { id: 42, attributes: { transactions: [
        { description: 'Rent', amount: '800.00', date: '2026-03-01', category_id: 7, source_name: 'Cash' },
        { description: 'Water', amount: 30, date: '2026-03-01', category_id: '8' },
    ] } };
    const rows = transactions([group]);
    expect(rows).toEqual(transactionSplits(group));
    expect(rows).toMatchObject([
        { id: '42', categoryId: '7', amount: 800, sourceName: 'Cash' },
        { id: '42', categoryId: '8', amount: 30, sourceName: '' },
    ]);
    expect(rows[0].key).not.toBe(rows[1].key);
});

test('preserves decimal strings when preparing editable budgets', () => {
    expect(categoryBudgets([{ category: 9, amount: '-100.00000000000001' }]))
        .toEqual([{ categoryId: '9', amount: '-100.00000000000001' }]);
});

test('rejects incomplete records and malformed amounts', () => {
    expect(() => transactionSplits({ id: 1, attributes: { transactions: [] } })).toThrow();
    expect(() => categoryDetail([])).toThrow();
    for (const amount of [null, '', '12abc', undefined]) {
        expect(() => categoryBudgets([{ category: 1, amount }])).toThrow();
    }
});
