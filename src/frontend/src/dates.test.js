import { expect, test } from 'vitest';
import { elapsedPercent, friendlyDate, localDate, reportMonth, transactionRange } from './dates';

test('uses 30 calendar days across leap day and DST without mutating today', () => {
    const today = new Date(2024, 2, 30, 0, 15);
    expect(transactionRange(new URLSearchParams(), today)).toEqual({
        start: '2024-02-29', end: '2024-03-30',
    });
    expect(localDate(today)).toBe('2024-03-30');
    expect(transactionRange(new URLSearchParams('start=2023-01-01'), today).start).toBe('2023-01-01');
});

test('report links and month labels use the same calendar boundaries', () => {
    expect(reportMonth({ start: '2026-01-01T00:00:00+12:00', end: '2026-01-31T23:59:59-05:00' }))
        .toEqual({ label: 'January', query: 'start=2026-01-01&end=2026-01-31' });
    expect(friendlyDate('2026-01-01')).toBe('Jan 1');
});

test('elapsed time stays within the reporting period', () => {
    const period = { start: '2026-01-01', end: '2026-01-03' };
    expect(elapsedPercent(period, new Date('2025-12-31'))).toBe(0);
    expect(elapsedPercent(period, new Date('2026-01-02'))).toBe(50);
    expect(elapsedPercent(period, new Date('2026-01-04'))).toBe(100);
    expect(elapsedPercent({ ...period, end: period.start }, new Date(period.start))).toBe(0);
});
