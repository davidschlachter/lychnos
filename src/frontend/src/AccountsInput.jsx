import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';

export default function AccountsInput({ name, label, options, loading, error }) {
    if (loading || error) {
        return (
            <TextField
                disabled={loading}
                label={label}
                required
                name={name}
                margin="normal"
                variant="outlined"
            />
        );
    }

    return (
        <Autocomplete
            freeSolo
            id={name}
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
                    label={label}
                    required
                    name={name}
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
