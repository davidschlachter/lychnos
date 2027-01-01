const transactionFormat = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export function formatAmount(amount) {
    return transactionFormat.format(amount);
}

export function formatDollars(amount) {
    return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function savings(income, expenses) {
    const saved = income + expenses;
    return {
        income,
        spent: -expenses,
        saved,
        rate: income === 0 ? null : Math.round(saved / income * 100),
    };
}

export function financialOverview(data, today) {
    const quarter = savings(data.incomeThreeMonths, data.expensesThreeMonths);
    const year = savings(data.incomeTwelveMonths, data.expensesTwelveMonths);
    // Project when 4% of net worth will cover the last twelve months of expenses.
    const rate = 0.04;
    const discount = rate / (1 + rate);
    const target = year.spent / rate;
    const growth = year.saved + discount * data.netWorth;
    const years = data.netWorth >= target ? 0 : growth > 0
        ? Math.round(Math.log((year.saved + target * discount) / growth) / Math.log(1 + rate))
        : null;
    return {
        netWorth: data.netWorth, quarter, year,
        retirementTarget: Math.round(target / 1000) * 1000,
        years,
        retirementYear: years === null ? null : today.getFullYear() + years,
    };
}
