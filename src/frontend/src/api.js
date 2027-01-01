import * as normalize from './apiResponses';
import fetchJson, { request } from './fetchJson';

const reports = '/api/reports/categorysummary/';
export const transactionFormAction = '/api/transactions/';

export const accounts = {
    url: '/api/accounts/?type=asset&type=revenue&type=expense',
    normalize: normalize.accounts,
};
export const categories = { url: '/api/categories/', normalize: normalize.categories };
export const categoryBudgets = { url: '/api/categorybudgets/', normalize: normalize.categoryBudgets };
export const categorySummaries = { url: reports, normalize: normalize.categorySummaries };
export const bigPicture = { url: '/api/bigpicture/', normalize: normalize.bigPicture };

export function categoryDetail(id) {
    return { url: reports + encodeURIComponent(id), normalize: normalize.categoryDetail };
}

export function transaction(id) {
    return { url: transactionFormAction + encodeURIComponent(id), normalize: normalize.transactionSplits };
}

export function transactions(range) {
    return { url: '/api/transactions?' + new URLSearchParams(range), normalize: normalize.transactions };
}

export function get({ url, normalize }, signal) {
    return fetchJson(url, { method: 'GET', signal }, normalize);
}

export function loadBudget(signal) {
    return Promise.all([get(categories, signal), get(categoryBudgets, signal)]);
}

export async function saveBudget(entries) {
    const response = await request(categoryBudgets.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entries),
    });
    // Budget replacement returns 201 with no response body.
    if (response.status !== 201) throw new Error(`Unexpected status ${response.status}`);
}
