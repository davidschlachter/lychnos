import { bigPicture } from './apiResponses';
import { financialOverview, formatDollars } from './finance';
import useToday from './useToday';
import useFetch from './useFetch';
import Header from './Header';
import Spinner from './Spinner';
import './BigPicture.css';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

function SavingsPeriod({ title, period }) {
    return (
        <>
            <Typography variant="h6" component="div" align="center" gutterBottom>
                {title}
            </Typography>
            <Typography variant="body1" component="div" align="center" gutterBottom>
                <table>
                    <tbody>
                        <tr><td>made</td><td>${formatDollars(period.income)}</td></tr>
                        <tr><td>spent</td><td>${formatDollars(period.spent)}</td></tr>
                        <tr><td>saved</td><td>${formatDollars(period.saved)}</td></tr>
                    </tbody>
                </table>
            </Typography>
            <Typography variant="body1" component="div" align="center" gutterBottom>
                Savings rate: <span className="bigPictureNumber">
                    {period.rate === null ? 'Unavailable' : `${period.rate}% of income saved`}
                </span>
            </Typography>
            <br />
        </>
    );
}

export default function BigPicture() {
    const today = useToday();
    const { response, error, loading } = useFetch('/api/bigpicture/', { normalize: bigPicture });

    if (loading) {
        return (
            <>
                <Header back_visibility="visible" title="Big Picture" />
                <Spinner />
            </>
        );
    }
    if (error) return <div className="error">{error}</div>;

    const { netWorth, quarter, year, retirementTarget, years, retirementYear } = financialOverview(response, today);

    return (
        <>
            <Header back_visibility="visible" title="Big Picture" />
            <Box sx={{ p: 2, pb: 8 }}>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Net worth is currently <span className="bigPictureNumber">${formatDollars(netWorth)}</span>
                </Typography>
                <br />
                <SavingsPeriod title="Last three months" period={quarter} />
                <SavingsPeriod title="Last twelve months" period={year} />
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    Retirement
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Based on 12-month expenses, need ${formatDollars(retirementTarget)} to retire.
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    {years === null ? 'No retirement estimate is available at the current savings rate.' : (
                        <>Based on 12-month savings rate, this will take <span className="bigPictureNumber">{years} years</span> (i.e. {retirementYear})</>
                    )}
                </Typography>
            </Box>
        </>
    );
}
