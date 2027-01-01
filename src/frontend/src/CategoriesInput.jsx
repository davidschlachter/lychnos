import * as api from './api';
import useFetch from "./useFetch";
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';

export default function CategoriesInput({ name, label }) {
    const { response, error, loading } = useFetch(api.categories);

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
            options={response.filter(c => c.ignore === false).map(c => (c.name)).sort()}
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