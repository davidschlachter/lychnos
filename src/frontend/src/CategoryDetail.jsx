import useScrollRestoration from './useScrollRestoration';
import useToday from './useToday';
import { elapsedPercent, reportMonth } from './dates';
import * as api from './api';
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
    const today = useToday();
    const { categoryId } = useParams();
    const { response: detail, error, loading } = useFetch(api.categoryDetail(categoryId));
    const rememberScrollPosition = useScrollRestoration(!loading && !error);

    if (error) {
        return <div>Error: {error}</div>;
    }

    if (loading) {
        return (
            <>
                <Header showBack title="Category details" />
                <Spinner />
            </>
        );
    }

    const percentElapsed = elapsedPercent(detail, today);
    const actualLabel = detail.sum > 0 ? 'Earned so far' : 'Spent so far';

    return (
        <>
            <Header showBack title="Category details" />
            <Box sx={{ p: 2, pb: 8 }}>
                <Typography variant="h6" component="div" align="center" gutterBottom>
                    {detail.name}
                </Typography>
                <Typography variant="subtitle1" component="div" align="center" gutterBottom>
                    Budgeted: {detail.amount}, {actualLabel}: {Math.round(detail.sum)}<br />
                    Left per month: <AmountLeft budget={detail.amount} actual={detail.sum} percentElapsed={percentElapsed} />{"; Left today: "} <LeftToday actual={detail.sum} budget={detail.amount} percentElapsed={percentElapsed} />
                </Typography>
                <div style={{ "width": "100%" }}>
                    <FillBar budget={detail.amount} actual={detail.sum} percentElapsed={percentElapsed} />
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
                            {detail.totals.map(item => {
                                const { label, query } = reportMonth(item);
                                return (
                                    <TableRow key={item.start} className="linkedRow">
                                        <TableCell>
                                            <Link onClick={rememberScrollPosition} to={`/txns/${detail.id}?${query}`}>{label}</Link>
                                        </TableCell>
                                        <TableCell>{Math.round(item.earned + item.spent)}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
        </>
    );
}
