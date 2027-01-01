import useToday from './useToday';
import { localDate } from './dates';
import * as api from './api';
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
        type: account.type,
        displayName: account.type === 'asset'
            ? `${account.name} ($${account.currentBalance})`
            : account.name,
    }));
}

function validationError(data, options) {
    const source = data.get('source_name')?.trim();
    const destination = data.get('destination_name')?.trim();
    const amount = data.get('amount')?.trim();

    if (!data.get('description')?.trim()) return 'Enter a description.';
    if (!source || !destination) return 'Enter both accounts.';
    if (source === destination) return 'Choose different source and destination accounts.';
    // The backend can infer a new account's type from the asset on the other side.
    if (options && !options.some(({ label, type }) =>
        type === 'asset' && (label === source || label === destination))) {
        return 'Use an existing asset account as the source or destination.';
    }
    if (!data.get('date')) return 'Enter a valid date.';
    if (!amount || !/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(amount) || !/[1-9]/.test(amount)) {
        return 'Enter a nonzero amount using a single decimal point or comma, such as 12.50 or 12,50.';
    }
    return '';
}

export default function NewTxn() {
    const { response, loading, error } = useFetch(api.accounts);
    const options = React.useMemo(() => accountOptions(response), [response]);
    const accountProps = { options, loading, error };
    const categories = useFetch(api.categories);
    const categoryOptions = React.useMemo(() => (categories.response ?? [])
        .filter(category => !category.ignore)
        .map(category => category.name)
        .sort(), [categories.response]);
    const [selectedCategory, setSelectedCategory] = React.useState(null);
    const [blurredDescription, setBlurredDescription] = React.useState('');
    // A blur can happen before the category request finishes.
    const category = selectedCategory ?? (blurredDescription
        ? categoryOptions.find(name => name.trim().toLowerCase() === blurredDescription)
        : null) ?? null;

    function handleDescriptionBlur(event) {
        if (!category) setBlurredDescription(event.target.value.trim().toLowerCase());
    }

    function handleCategoryChange(value) {
        setBlurredDescription('');
        setSelectedCategory(value);
    }

    const [submitted, setSubmitted] = React.useState(false);
    const [message, setMessage] = React.useState('');

    function handleSubmit(event) {
        if (loading || submitted) {
            event.preventDefault();
            return;
        }
        const problem = validationError(new FormData(event.currentTarget), error ? null : options);
        setMessage(problem);
        if (problem) {
            event.preventDefault();
            return;
        }
        setSubmitted(true);
    }

    const today = useToday();

    return (
        <>
            <Header title="New transaction" />
            <Box sx={{ p: 2, pb: 8 }} component="form" action={api.transactionFormAction} method="POST" onSubmit={handleSubmit}>
                <Stack direction="column">
                    <TextField
                        required
                        name="description"
                        id="description"
                        label="Description"
                        onBlur={handleDescriptionBlur}
                        variant="outlined"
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
                        margin="normal"
                        autoComplete="off"
                        slotProps={{ htmlInput: { max: '9999-12-31' } }}
                        defaultValue={localDate(today)}
                    />
                    <CategoriesInput
                        name="category_name"
                        label="Category"
                        options={categoryOptions}
                        loading={categories.loading}
                        error={categories.error}
                        value={category}
                        onChange={handleCategoryChange}
                    />
                    <TextField
                        required
                        id="amount"
                        name="amount"
                        label="Amount"
                        variant="outlined"
                        margin="normal"
                        autoComplete="off"
                        slotProps={{
                            htmlInput: { inputMode: 'decimal' }
                        }}
                    />
                    {message && <p role="alert">{message}</p>}
                    <Button
                        id="saveButton"
                        variant="contained"
                        name="submitButton"
                        type="submit"
                        loading={submitted}
                        disabled={loading || submitted}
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
