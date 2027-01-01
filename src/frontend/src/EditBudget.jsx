import React from 'react';
import EditBudgetForm from './EditBudgetForm';
import Header from './Header';
import Spinner from './Spinner';
import { categories as normalizeCategories, categoryBudgets } from './apiResponses';
import fetchJson from './fetchJson';

function createBudget(categories, budgets) {
    const amounts = Object.fromEntries(budgets.map(({ categoryId, amount }) => [categoryId, amount]));
    const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));
    const budget = Object.fromEntries(sorted.map(({ id, name }) => {
        const amount = String(amounts[id] ?? 0);
        return [id, { id, name, amount, enabled: Number(amount) !== 0 }];
    }));
    return { categoryIds: sorted.map(({ id }) => id), budget };
}

export default function EditBudget() {
    const [model, setModel] = React.useState(null);
    const [loadFailed, setLoadFailed] = React.useState(false);

    React.useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        async function loadBudget() {
            try {
                const [categories, budgets] = await Promise.all([
                    fetchJson('/api/categories/', { signal }, normalizeCategories),
                    fetchJson('/api/categorybudgets/', { signal }, categoryBudgets),
                ]);
                if (!signal.aborted) setModel(createBudget(categories, budgets));
            } catch {
                if (signal.aborted) return;
                controller.abort();
                setLoadFailed(true);
            }
        }
        loadBudget();
        return () => controller.abort();
    }, []);

    function updateRow(id, change) {
        setModel(({ categoryIds, budget }) => ({
            categoryIds,
            budget: { ...budget, [id]: { ...budget[id], ...change } },
        }));
    }

    return (
        <>
            <Header back_visibility="visible" title="Edit budget" />
            {loadFailed ? <p role="alert">Could not load the budget.</p> :
                model ? <EditBudgetForm categoryIds={model.categoryIds} budget={model.budget} onChange={updateRow} /> : <Spinner />}
        </>
    );
}
