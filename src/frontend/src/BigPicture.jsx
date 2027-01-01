import { bigPicture } from './apiResponses';
import useFetch from "./useFetch";
import Header from './Header';
import Spinner from './Spinner'
import './BigPicture.css';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function BigPicture() {
    const { response, error, loading } = useFetch('/api/bigpicture/', { normalize: bigPicture });

    if (loading) {
        return (
            <>
                <Header back_visibility="visible" title="Big Picture"></Header>
                <Spinner />
            </>
        );
    }
    if (error) {
        return <div className="error">{error}</div>;
    }

    const { netWorth, incomeTwelveMonths, expensesTwelveMonths, incomeThreeMonths, expensesThreeMonths } = response;

    // Essentially, this page calculates how long, at the current savings rate,
    // it will take for 4% of net worth (approximate withdrawal rate) to be
    // equal to our current annual spending.
    const currentYear = new Date().getFullYear()

    const assumedInterestRate = 0.04
    const discountRate = assumedInterestRate / (1 + assumedInterestRate)

    const savingsNeededToRetire = (-1 * expensesTwelveMonths) / assumedInterestRate
    const annualAmountSaved = (incomeTwelveMonths + expensesTwelveMonths)
    const yearsToSave = Math.log((annualAmountSaved + savingsNeededToRetire * discountRate) / (annualAmountSaved + discountRate * netWorth)) / Math.log(assumedInterestRate + 1)

    return (
        <>
            <Header back_visibility="visible" title="Big Picture"></Header>
            <Box sx={{ p: 2, pb: 8 }}>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Net worth is currently <span className="bigPictureNumber">${formatDollars(netWorth)}</span>
                </Typography>
                <br />
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    Last three months
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    <table>
                        <tbody>
                            <tr>
                                <td>made</td>
                                <td>${formatDollars(incomeThreeMonths)}</td>
                            </tr>
                            <tr>
                                <td>spent</td>
                                <td>${formatDollars(-1 * expensesThreeMonths)}</td>
                            </tr>
                            <tr>
                                <td>saved</td>
                                <td>${formatDollars(incomeThreeMonths + expensesThreeMonths)}</td>
                            </tr>
                        </tbody>
                    </table>
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Savings rate: <span className="bigPictureNumber">{Math.round(((incomeThreeMonths + expensesThreeMonths) / incomeThreeMonths) * 100)}% of income saved</span>
                </Typography>
                <br />
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    Last twelve months
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    <table>
                        <tbody>
                            <tr>
                                <td>made</td>
                                <td>${formatDollars(incomeTwelveMonths)}</td>
                            </tr>
                            <tr>
                                <td>spent</td>
                                <td>${formatDollars(-1 * expensesTwelveMonths)}</td>
                            </tr>
                            <tr>
                                <td>saved</td>
                                <td>${formatDollars(incomeTwelveMonths + expensesTwelveMonths)}</td>
                            </tr>
                        </tbody>
                    </table>
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Savings rate: <span className="bigPictureNumber">{Math.round(((incomeTwelveMonths + expensesTwelveMonths) / incomeTwelveMonths) * 100)}% of income saved</span>
                </Typography>
                <br />
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    Retirement
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Based on 12-month expenses, need ${formatDollars(Math.round(savingsNeededToRetire / 1000) * 1000)} to retire.
                </Typography>
                <Typography variant="body1" component="div" align="center" gutterBottom>
                    Based on 12-month savings rate, this will take <span className="bigPictureNumber">{Math.round(yearsToSave)} years</span> (i.e. {currentYear + Math.round(yearsToSave)})
                </Typography>
            </Box>
        </>
    );
}

function formatDollars(x) {
    return Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
