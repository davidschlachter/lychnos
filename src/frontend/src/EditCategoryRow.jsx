import { memo } from 'react';
import { monthlyBudget } from './budget';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';

export default memo(function EditCategoryRow({ row, invalid, saving, onChange }) {
    const { id, name } = row;
    return (
        <TableRow>
            <TableCell>
                <label>
                    <input
                        type="checkbox"
                        checked={row.enabled}
                        disabled={saving}
                        onChange={event => onChange(id, { enabled: event.target.checked })}
                    /> {name}
                </label>
            </TableCell>
            <TableCell>
                <TextField
                    disabled={!row.enabled || saving}
                    required
                    id={id + "amount"}
                    name="amount"
                    label="Amount"
                    margin="normal"
                    autoComplete="off"
                    value={row.enabled ? row.amount : ''}
                    onChange={event => onChange(id, { amount: event.target.value })}
                    error={invalid}
                    helperText={invalid ? 'Enter an amount such as -1200.50 or +250.' : ''}
                    slotProps={{ htmlInput: { 'aria-label': name + ' amount' } }}
                />
            </TableCell>
            <TableCell>{invalid ? '—' : monthlyBudget(row)}</TableCell>
        </TableRow>
    );
});
