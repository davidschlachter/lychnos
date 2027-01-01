import { accounts } from './apiResponses';
import * as React from 'react';
import useFetch from './useFetch';
import AccountsInput from "./AccountsInput";
import CategoriesInput from "./CategoriesInput";
import Header from './Header';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button'
import SaveIcon from '@mui/icons-material/Save';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';

function accountOptions(response) {
    // Keep the first account for each name, in API order.
    const accountsByName = (response ?? []).reduce((byName, account) => {
        if (!byName.has(account.name)) byName.set(account.name, account);
        return byName;
    }, new Map());
    return Array.from(accountsByName.values(), account => ({
        label: account.name,
        displayName: account.type === 'asset'
            ? `${account.name} ($${account.currentBalance})`
            : account.name,
    }));
}

export default function NewTxn() {
    const { response, loading, error } = useFetch('/api/accounts/?type=asset&type=revenue&type=expense', { normalize: accounts });
    const options = React.useMemo(() => accountOptions(response), [response]);
    const accountProps = { options, loading, error };
    const [submitted, setSubmitted] = React.useState(false);
    function handleClick() {
        setSubmitted(true);
        return true;
    }

    let now = new Date()

    return (
        <>
            <Header back_visibility="hidden" title="New transaction"></Header>
            <Box sx={{ p: 2, pb: 8 }} component="form" action="/api/transactions/" method="POST" onSubmit={handleClick} >
                <Stack direction="column">
                    <TextField
                        required
                        name="description"
                        id="description"
                        label="Description"
                        variant="outlined"
                        align="center"
                        margin="normal"
                        autoComplete="off"
                    />
                    <AccountsInput {...accountProps} name="source_name" label="Source account" />
                    <AccountsInput {...accountProps} name="destination_name" label="Destination account" />
                    <TextField
                        required
                        id="date"
                        name="date"
                        type="date"
                        variant="outlined"
                        align="center"
                        margin="normal"
                        autoComplete="off"
                        // en-CA is different between iOS Safari and every other
                        // browser! However, fr-CA seems to always be
                        // yyyy-mm-dd.
                        defaultValue={now.toLocaleDateString('fr-CA')}
                    />
                    <CategoriesInput name="category_name" label="Category" />
                    <TextField
                        required
                        id="amount"
                        name="amount"
                        label="Amount"
                        variant="outlined"
                        align="center"
                        margin="normal"
                        autoComplete="off"
                        slotProps={{
                            htmlInput: { inputMode: 'decimal', pattern: '[0-9.,]*' }
                        }}
                    />
                    <Button
                        id="saveButton"
                        variant="contained"
                        name="submitButton"
                        type="submit"
                        loading={submitted}
                        disabled={submitted}
                        startIcon={<SaveIcon />}
                        loadingPosition="start"
                        sx={{ m: 1 }}
                    >
                        Save
                    </Button>
                </Stack>
            </Box>
        </>
    );
}
