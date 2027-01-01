import useToday from './useToday';
import { elapsedPercent } from './dates';
import { sortSummaries } from './budget';
import { categorySummaries } from './apiResponses';
import { useLayoutEffect } from 'react';
import useFetch from './useFetch';
import './CategorySummaries.css';
import FillBar from './FillBar'
import Spinner from './Spinner'
import Box from '@mui/material/Box';
import Header from './Header';
import LeftToday from './LeftToday';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { Link } from 'react-router-dom';

export default function CategorySummaries() {
    const today = useToday();
    const { response: data, error, loading } = useFetch('/api/reports/categorysummary/', { normalize: categorySummaries });

    useLayoutEffect(() => {
        if (loading || !Array.isArray(data)) return;
        const position = sessionStorage.getItem('scrollPosition');
        if (position !== null) {
            window.scrollTo(0, Number(position));
            sessionStorage.removeItem('scrollPosition');
        }
    }, [loading, data]);

    function rememberScrollPosition() {
        sessionStorage.setItem('scrollPosition', String(window.scrollY));
    }

    if (error) {
        return <div>Error: {error}</div>;
    }

    if (loading) {
        return (
            <>
                <Header back_visibility="hidden" title="Category summaries" budgetedit={true}></Header>
                <Spinner />
            </>
        );
    }

    if (data.length === 0) {
        return (
            <>
                <Header back_visibility="hidden" title="Category summaries" budgetedit={true}></Header>
                <Box sx={{ p: 2, pb: 8 }}>
                    <div>Please <Link to="/budget/">create a budget for this year</Link>.</div>
                </Box>
            </>
        );
    }

    const timeSpent = elapsedPercent(data[0], today);
    const summaries = sortSummaries(data);

    return (
        <>
            <Header back_visibility="hidden" title="Category summaries" budgetedit={true}></Header>
            <Box sx={{ p: 2, pb: 8 }}>
                <TableContainer component={Paper} style={{ "overflowY": "hidden" }}>
                    <Table style={{ "width": "100%" }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>Category</TableCell>
                                <TableCell>Progress</TableCell>
                                <TableCell>Have today</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {summaries.map(item => (
                                <TableRow key={item.categoryBudgetId} className="linkedRow">
                                    <TableCell>
                                        <Link to={"/categorydetail/" + item.categoryBudgetId} onClick={rememberScrollPosition}>
                                            {item.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell width="99%"><FillBar amount={item.amount} sum={item.sum} now={timeSpent}></FillBar></TableCell>
                                    <TableCell style={{
                                        'fontFamily': "monospace",
                                        'textAlign': "right",
                                        'fontSize': "110%",
                                        'fontWeight': "600"
                                    }}><LeftToday actual={item.sum} budgetted={item.amount} timeSpent={timeSpent} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
        </>
    );
}
