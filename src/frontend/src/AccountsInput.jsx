import useFetch from "./useFetch";
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';

export default function AccountsInput(props) {
    const { response, error, loading } = useFetch(
        "/api/accounts/?type=asset&type=revenue&type=expense",
        {
            query: {},
        }
    );

    if (loading) {
        return (
            <TextField
                disabled
                label={props.label}
                required
                name={props.name}
                margin="normal"
                variant="outlined"
            />
        );
    }
    if (error) {
        return (
            <TextField
                label={props.label}
                required
                name={props.name}
                margin="normal"
                variant="outlined"
            />
        );
    }

    // Keep the first account for each name, in API order.
    const accountsByName = (response ?? []).reduce((accounts, { attributes }) => {
        if (!accounts.has(attributes.name)) accounts.set(attributes.name, attributes);
        return accounts;
    }, new Map());
    const options = Array.from(accountsByName.values(), account => ({
        label: account.name,
        displayName: account.type === 'asset'
            ? `${account.name} ($${account.current_balance})`
            : account.name,
    }));

    return (
        <Autocomplete
            freeSolo
            id={props.name}
            openOnFocus
            options={options}
            getOptionLabel={(option) => option.label}
            autoComplete="off"
            renderOption={(props, option) => (
                <Box component="li" {...props}>
                    {option.displayName}
                </Box>
            )}
            renderInput={(params) => (
                <TextField
                    {...params}
                    label={props.label}
                    required
                    name={props.name}
                    margin="normal"
                    variant="outlined"
                    autoComplete="off"
                    slotProps={{
                        ...params.slotProps,
                        htmlInput: {
                            ...params.slotProps.htmlInput,
                            type: 'search',
                        }
                    }}
                />
            )}
        />
    );

}