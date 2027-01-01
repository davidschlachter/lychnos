// Convert wire formats once. Reject malformed financial data rather than assuming zero.
function list(value, label) {
    if (!Array.isArray(value)) throw new Error(`Invalid ${label} response`);
    return value;
}

function text(value, label) {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`Invalid ${label}`);
    return value;
}

function id(value) {
    if (!['number', 'string'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
        throw new Error('Invalid identifier');
    }
    return String(value);
}

function decimal(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    if (typeof value !== 'string' || !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)
        || !Number.isFinite(Number(value))) throw new Error('Invalid monetary amount');
    return value;
}

function date(value) {
    if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw new Error('Invalid date');
    return value;
}

export function transactionSplits(group) {
    const transactionId = id(group?.id);
    const splits = list(group.attributes?.transactions, 'transaction');
    if (!splits.length) throw new Error('Transaction has no entries');
    return splits.map((entry, index) => ({
        id: transactionId,
        key: `${transactionId}:${index}`,
        description: text(entry.description || group.attributes.group_title || 'Transaction', 'description'),
        amount: Number(decimal(entry.amount)),
        date: date(entry.date),
        categoryId: String(entry.category_id ?? ''),
        categoryName: String(entry.category_name ?? ''),
        sourceId: String(entry.source_id ?? ''),
        sourceName: String(entry.source_name ?? ''),
        destinationName: String(entry.destination_name ?? ''),
    }));
}

export function transactions(data) {
    return list(data ?? [], 'transactions').flatMap(transactionSplits);
}

export function accounts(data) {
    return list(data ?? [], 'accounts').map(({ attributes }) => ({
        name: text(attributes.name, 'account name'),
        type: attributes.type,
        currentBalance: attributes.type === 'asset' ? decimal(attributes.current_balance) : null,
    }));
}

export function categories(data) {
    return list(data, 'categories').map(category => ({
        id: id(category.id),
        name: text(category.name, 'category name'),
        ignore: category.ignore === true,
    }));
}

export function categoryBudgets(data) {
    return list(data, 'category budgets').map(row => ({
        categoryId: id(row.category),
        amount: decimal(row.amount),
    }));
}

function summary(row) {
    return {
        name: text(row.name, 'category name'),
        start: date(row.start),
        end: date(row.end),
        amount: Number(decimal(row.amount)),
        sum: Number(decimal(row.sum)),
    };
}

export function categorySummaries(data) {
    return list(data, 'category summaries').map(row => ({
        ...summary(row),
        categoryBudgetId: id(row.category_budget_id),
    }));
}

export function categoryDetail(data) {
    const [row] = list(data, 'category details');
    if (!row) throw new Error('No category details could be fetched.');
    return {
        ...summary(row),
        id: id(row.id),
        totals: list(row.totals, 'monthly totals').map(month => ({
            start: date(month.start),
            end: date(month.end),
            earned: Number(decimal(month.earned)),
            spent: Number(decimal(month.spent)),
        })),
    };
}

export function bigPicture(data) {
    return {
        netWorth: Number(decimal(data.net_worth)),
        incomeTwelveMonths: Number(decimal(data.income_twelve_months)),
        expensesTwelveMonths: Number(decimal(data.expenses_twelve_months)),
        incomeThreeMonths: Number(decimal(data.income_three_months)),
        expensesThreeMonths: Number(decimal(data.expenses_three_months)),
    };
}
