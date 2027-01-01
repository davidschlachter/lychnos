import React from 'react';
import EditCategoryRow from './EditCategoryRow';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper';
import SaveIcon from '@mui/icons-material/Save';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

const signedDecimal = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

export default function EditBudgetForm(props) {
    const [error, setError] = React.useState(false);
    const [submitted, setSubmitted] = React.useState(false);
    const [budget, setBudget] = React.useState(() =>
        Object.fromEntries(Object.entries(props.seed).map(([id, amount]) =>
            [id, { enabled: Number(amount) !== 0, amount: String(amount) }]
        ))
    );
    const categories = React.useMemo(() =>
        [...props.categories].sort((a, b) => a.name.localeCompare(b.name)), [props.categories]);

    function updateBudget(id, change) {
        setBudget(previous => ({ ...previous, [id]: { ...previous[id], ...change } }));
        setError(false);
    }

    const invalid = new Set();
    let income = 0;
    let expenses = 0;
    for (const [id, { enabled, amount }] of Object.entries(budget)) {
        if (!enabled) continue;
        const value = Number(amount);
        if (!signedDecimal.test(amount) || !Number.isFinite(value)) invalid.add(id);
        else if (value > 0) income += value;
        else expenses += value;
    }

    async function submitForm(event) {
        event.preventDefault();
        if (invalid.size || submitted) return;
        setSubmitted(true);
        setError(false);
        try {
            const entries = Object.entries(budget)
                .filter(([, row]) => row.enabled)
                .map(([id, row]) => ({ category: Number(id), amount: row.amount }));
            // The replacement API rejects empty arrays and skips zero amounts.
            if (entries.length === 0 && categories.length) {
                entries.push({ category: Number(categories[0].id), amount: '0' });
            }
            const response = await fetch('/api/categorybudgets/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(entries),
            });
            if (response.status === 201) {
                window.location.href = '/app/';
                return;
            }
            setError(true);
        } catch {
            setError(true);
        }
        setSubmitted(false);
    }

    return (
        <>
            <Box component="form" onSubmit={submitForm} sx={{ p: 2, pb: 8 }}>
                <Typography variant="subtitle1" component="div" align="center" gutterBottom>
                    {invalid.size ? 'Correct the highlighted amounts to see totals.' : (
                        <>Income: ${income.toFixed(2)}, Expenses: ${expenses.toFixed(2)}<br />
                            Net: ${(income + expenses).toFixed(2)}</>
                    )}
                </Typography>
                <TableContainer component={Paper}>
                    <Table style={{ "width": "100%" }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>Category</TableCell>
                                <TableCell>Budget</TableCell>
                                <TableCell>Monthly</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {categories.map(item => (
                                <EditCategoryRow key={item.id} id={item.id} name={item.name} row={budget[item.id]}
                                    invalid={invalid.has(String(item.id))} saving={submitted} updateFunc={updateBudget} />
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
                {error && <p role="alert">Could not save your budget. Please try again.</p>}
                <Stack direction="column" sx={{ justifyContent: "center" }}>
                    <Button
                        variant="contained"
                        name="submitButton"
                        size="large"
                        align="center"
                        loading={submitted}
                        disabled={submitted}
                        startIcon={<SaveIcon />}
                        loadingPosition="start"
                        sx={{ m: 1 }}
                        type="submit"
                    >
                        Save
                    </Button>
                </Stack>
            </Box>
        </>
    );
}
