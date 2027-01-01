export function createBudget(categories, budgets) {
    const amounts = Object.fromEntries(budgets.map(({ categoryId, amount }) => [categoryId, amount]));
    const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));
    const budget = Object.fromEntries(sorted.map(({ id, name }) => {
        const amount = String(amounts[id] ?? 0);
        return [id, { id, name, amount, enabled: Number(amount) !== 0 }];
    }));
    return { categoryIds: sorted.map(({ id }) => id), budget };
}

const signedDecimal = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

export function budgetTotals(categoryIds, budget) {
    const invalid = new Set();
    const enabledIds = categoryIds.filter(id => budget[id].enabled);
    let income = 0;
    let expenses = 0;
    for (const id of enabledIds) {
        const { amount } = budget[id];
        const value = Number(amount);
        if (!signedDecimal.test(amount) || !Number.isFinite(value)) invalid.add(id);
        else if (value > 0) income += value;
        else expenses += value;
    }
    return {
        invalid, enabledIds,
        income: income.toFixed(2),
        expenses: expenses.toFixed(2),
        net: (income + expenses).toFixed(2),
    };
}

export function monthlyBudget(row) {
    return row.enabled ? Math.round(Number(row.amount) / 12) : 0;
}

export function sortSummaries(rows) {
    const key = ({ amount, sum }) => Math.abs(amount) > Math.abs(sum) ? amount : sum;
    return [...rows].sort((a, b) => key(a) - key(b));
}

export function monthlyTotal({ earned, spent }) {
    return Math.round(earned + spent);
}

export function categoryActivity(totals) {
    const total = totals.reduce((sum, month) => sum + monthlyTotal(month), 0);
    return { total, earned: total > 0 };
}

export function monthlyRemaining(amount, sum, percent) {
    // In the final month, show the full balance.
    const months = percent > 91.667 ? 1 : 12 * (1 - percent / 100);
    const rounded = Math.round((amount - sum) / months);
    const exceeded = Math.sign(rounded) !== Math.sign(amount);
    const magnitude = Math.abs(rounded);
    return {
        value: magnitude < 2 ? 0 : exceeded ? -magnitude : magnitude,
        reachedIncomeGoal: amount > 0 && exceeded && (rounded !== 0 || percent > 91.667),
        overspent: amount < 0 && exceeded && magnitude > 10,
    };
}

export function dailyBalance(actual, budget, percent) {
    const expected = budget * percent / 100;
    const ahead = Math.abs(actual) > Math.abs(expected);
    let status = 'okay';
    if (ahead) {
        // Allow one month of spending ahead of schedule for recurring bills.
        if (budget > 0) status = 'exceeded';
        else status = Math.abs(actual) > Math.abs(expected) + Math.abs(budget) / 12
            ? 'danger' : 'caution';
    }
    return { ahead, status, difference: Math.round(Math.abs(actual - expected)) };
}

export function budgetProgress(amount, sum, percent) {
    const height = amount > 0 ? 28 : Math.max(Math.abs(sum), Math.abs(amount)) * 56 / 15000;
    if (amount >= 0 && sum < 0) return { width: 100, height, status: 'danger' };
    if (amount <= 0 && sum >= 0) return { width: 0, height, status: 'okay' };
    const ratio = sum / amount;
    let status = 'okay';
    if (amount < 0 && ratio > 1) status = 'danger';
    else if (amount < 0 && ratio > percent / 100 + 1 / 12) status = 'caution';
    return { width: Math.min(100, ratio * 100), height, status };
}
