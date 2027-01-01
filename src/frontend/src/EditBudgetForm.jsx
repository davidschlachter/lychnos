import * as api from './api';
import { budgetTotals } from './budget';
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

export default function EditBudgetForm({ categoryIds, initialBudget }) {
    const [budget, setBudget] = React.useState(initialBudget);
    const [status, setStatus] = React.useState('idle');
    const submitted = status === 'saving';

    const updateBudget = React.useCallback((id, change) => {
        setBudget(current => ({
            ...current,
            [id]: { ...current[id], ...change },
        }));
        setStatus('idle');
    }, []);

    const { invalid, enabledIds, income, expenses, net } = budgetTotals(categoryIds, budget);

    async function submitForm(event) {
        event.preventDefault();
        if (!categoryIds.length || invalid.size || submitted) return;
        setStatus('saving');
        try {
            // The replacement API rejects empty arrays and skips zero amounts.
            const payload = enabledIds.length
                ? enabledIds.map(id => ({ category: Number(id), amount: budget[id].amount }))
                : [{ category: Number(categoryIds[0]), amount: '0' }];
            await api.saveBudget(payload);
            window.location.href = '/app/';
        } catch {
            setStatus('error');
        }
    }

    return (
        <>
            <Box component="form" onSubmit={submitForm} sx={{ p: 2, pb: 8 }}>
                <Typography variant="subtitle1" component="div" align="center" gutterBottom>
                    {invalid.size ? 'Correct the highlighted amounts to see totals.' : (
                        <>Income: ${income}, Expenses: ${expenses}<br />
                            Net: ${net}</>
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
                            {categoryIds.map(id => (
                                <EditCategoryRow key={id} row={budget[id]}
                                    invalid={invalid.has(id)} saving={submitted} onChange={updateBudget} />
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
                        disabled={submitted || !categoryIds.length}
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
