import useFetch from './useFetch';
import AmountLeft from './AmountLeft';
import Box from '@mui/material/Box';
import FillBar from './FillBar';
import Header from './Header';
import LeftToday from './LeftToday';
import Paper from '@mui/material/Paper';
import Spinner from './Spinner';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { Link, useParams } from 'react-router-dom';

export default function CategoryDetail() {
    const { categoryId } = useParams();
    const { response: details, error, loading } = useFetch(
        '/api/reports/categorysummary/' + categoryId
    );

    if (error) {
        return <div>Error: {error}</div>;
    }

    if (loading) {
        return (
            <>
                <Header back_visibility="visible" title="Category details"></Header>
                <Spinner />
            </>
        );
    }

    if (details?.error) {
        return <div>Error: {details.error}</div>;
    }

    const detail = details?.[0];
    if (!Array.isArray(detail?.totals)) {
        return <div>Error: no category details could be fetched.</div>;
    }

    const start = new Date(detail.start)
    const end = new Date(detail.end)
    const now = new Date()
    const timeSpent = (Math.abs(now - start) / Math.abs(end - start)) * 100
    const totalSpent = detail.totals.reduce((total, item) =>
        total + Math.round(parseFloat(item.earned) + parseFloat(item.spent)), 0);
    const actualLabel = totalSpent > 0 ? 'Earned so far' : 'Spent so far';
    return (
        <>
            <Header back_visibility="visible" title="Category details"></Header>
            <Box sx={{ p: 2, pb: 8 }}>
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    {detail.name}
                </Typography>
                <Typography variant="subtitle1" component="div" align="center" gutterBottom>
                    Budgeted: {detail.amount}, {actualLabel}: {totalSpent}<br />
                    Left per month: <AmountLeft amount={detail.amount} sum={totalSpent} timeSpent={timeSpent} />{"; Left today: "} <LeftToday actual={totalSpent} budgetted={detail.amount} timeSpent={timeSpent} />
                </Typography>
                <div style={{ "width": "100%" }}>
                    <FillBar amount={detail.amount} sum={detail.sum} now={timeSpent}></FillBar>
                </div>
                <br />
                <TableContainer component={Paper}>
                    <Table style={{ "width": "100%" }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>Month</TableCell>
                                <TableCell>Sum</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {detail.totals.map(item => (
                                <TableRow key={item.start} className="linkedRow">
                                    <TableCell>
                                        <Link to={"/txns/" + detail.id + "?start=" + encodeURIComponent(new Date(item.start).toLocaleDateString('en-CA')) + "&end=" + encodeURIComponent(new Date(item.end).toLocaleDateString('en-CA'))}>
                                            {Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(item.start.replace("Z", "")))}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{Math.round(parseFloat(item.earned) + parseFloat(item.spent))}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
        </>
    );
}
