import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';

export default function CategoriesInput({ name, label, options, loading, error, value, onChange }) {
    if (loading) {
        return (
            <TextField
                disabled
                label={label}
                name={name}
                margin="normal"
                variant="outlined"
            />
        );
    }
    if (error) {
        return (
            <TextField
                label={label}
                name={name}
                margin="normal"
                autoComplete="off"
                variant="outlined"
            />
        );
    }
    return (
        <Autocomplete
            id={name}
            openOnFocus
            options={options}
            value={value}
            onChange={(_, nextValue) => onChange(nextValue)}
            sx={{ width: 300 }}
            renderInput={(params) => <TextField
                {...params}
                label={label}
                name={name}
                margin="normal"
                autoComplete="off"
                variant="outlined"
            />}
        />
    );
}
