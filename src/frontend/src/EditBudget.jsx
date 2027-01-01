import { createBudget } from './budget';
import React from 'react';
import EditBudgetForm from './EditBudgetForm';
import Header from './Header';
import Spinner from './Spinner';
import { categories as normalizeCategories, categoryBudgets } from './apiResponses';
import fetchJson from './fetchJson';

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
