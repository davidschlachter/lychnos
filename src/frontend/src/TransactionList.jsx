import { formatAmount } from './finance';
import { transactionRange } from './dates';
import useToday from './useToday';
import { transactions } from './apiResponses';
import './TransactionList.css';
import AccountIcon from './AccountIcon';
import FriendlyDate from './FriendlyDate';
import Spinner from './Spinner';
import useFetch from "./useFetch";
import Box from '@mui/material/Box';
import Header from './Header';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { Link, useParams, useSearchParams } from 'react-router-dom';

export default function TransactionList() {
    const { categoryID } = useParams();
    let back_visibility;
    if (typeof categoryID === 'undefined') {
        back_visibility = "hidden";
    } else {
        back_visibility = "visible";
    }

    const [searchParams] = useSearchParams();
    const today = useToday();
    const query = transactionRange(searchParams, today);

    const { response, error, loading } = useFetch('/api/transactions', { query, normalize: transactions });

    if (loading) {
        return (
            <>
                <Header back_visibility={back_visibility} title="Transactions"></Header>
                <Spinner />
            </>

        );
    }
    if (error) {
        return <div className="error">{error}</div>;
    }

    const txns = categoryID === undefined
        ? response
        : response.filter(item => item.categoryId === categoryID);

    return (
        <>
            <Header back_visibility={back_visibility} title="Transactions"></Header>
            <Box sx={{ pb: 8 }}>
                <TableContainer>
                    <Table className="txnList" style={{ "width": "100%" }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>Description</TableCell>
                                <TableCell className="txnListAmount">Amount</TableCell>
                                <TableCell className="txnListFrom">From</TableCell>
                                <TableCell>To</TableCell>
                                <TableCell>Date</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {txns.map(item => (
                                <TableRow key={item.key} className="linkedRow">
                                    <TableCell>
                                        <Link to={"/txn/" + item.id}>
                                            {item.description}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{formatAmount(item.amount)}</TableCell>
                                    <TableCell><AccountIcon account_id={item.sourceId} /> <span className="srcName">{item.sourceName}</span></TableCell>
                                    <TableCell>{item.destinationName}</TableCell>
                                    <TableCell><FriendlyDate date={item.date} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
        </>
    );
}
