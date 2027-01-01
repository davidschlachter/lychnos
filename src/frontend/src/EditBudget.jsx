import React from 'react';
import EditBudgetForm from './EditBudgetForm';
import Header from './Header';
import Spinner from './Spinner';
import fetchJson from './fetchJson';

function createBudget(categories, budgets) {
    const amounts = new Map(budgets.map(({ category, amount }) => [category, amount]));
    return categories.map(({ id, name }) => {
        const amount = String(amounts.get(id) ?? 0);
        return { id, name, amount, enabled: Number(amount) !== 0 };
    }).sort((a, b) => a.name.localeCompare(b.name));
}

export default function EditBudget() {
    const [budget, setBudget] = React.useState(null);
    const [loadFailed, setLoadFailed] = React.useState(false);

    React.useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        async function loadBudget() {
            try {
                const [categories, budgets] = await Promise.all([
                    fetchJson('/api/categories/', { signal }),
                    fetchJson('/api/categorybudgets/', { signal }),
                ]);
                if (!signal.aborted) setBudget(createBudget(categories, budgets));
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
        setBudget(rows => rows.map(row => row.id === id ? { ...row, ...change } : row));
    }

    return (
        <>
            <Header back_visibility="visible" title="Edit budget" />
            {loadFailed ? <p role="alert">Could not load the budget.</p> :
                budget ? <EditBudgetForm budget={budget} onChange={updateRow} /> : <Spinner />}
        </>
    );
}
