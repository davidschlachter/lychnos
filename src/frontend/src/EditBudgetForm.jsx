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

export default function EditBudgetForm({ budget, onChange }) {
    const [status, setStatus] = React.useState('idle');
    const submitted = status === 'saving';

    function updateBudget(id, change) {
        onChange(id, change);
        setStatus('idle');
    }

    const invalid = new Set();
    const enabledRows = budget.filter(row => row.enabled);
    let income = 0;
    let expenses = 0;
    for (const { id, amount } of enabledRows) {
        const value = Number(amount);
        if (!signedDecimal.test(amount) || !Number.isFinite(value)) invalid.add(id);
        else if (value > 0) income += value;
        else expenses += value;
    }

    async function submitForm(event) {
        event.preventDefault();
        if (!budget.length || invalid.size || submitted) return;
        setStatus('saving');
        try {
            // The replacement API rejects empty arrays and skips zero amounts.
            const payload = enabledRows.length
                ? enabledRows.map(({ id, amount }) => ({ category: Number(id), amount }))
                : [{ category: Number(budget[0].id), amount: '0' }];
            const response = await fetch('/api/categorybudgets/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (response.status === 201) {
                window.location.href = '/app/';
                return;
            }
            setStatus('error');
        } catch {
            setStatus('error');
        }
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
                            {budget.map(row => (
                                <EditCategoryRow key={row.id} row={row}
                                    invalid={invalid.has(row.id)} saving={submitted} onChange={updateBudget} />
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
                {status === 'error' && <p role="alert">Could not save your budget. Please try again.</p>}
                <Stack direction="column" sx={{ justifyContent: "center" }}>
                    <Button
                        variant="contained"
                        name="submitButton"
                        size="large"
                        align="center"
                        loading={submitted}
                        disabled={submitted || !budget.length}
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
