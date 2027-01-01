import { transactionSplits } from './apiResponses';
import FriendlyDate from './FriendlyDate';
import Header from './Header';
import Spinner from "./Spinner";
import useFetch from "./useFetch";
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useParams } from "react-router-dom";

export default function TransactionDetail() {
    const { txnID } = useParams();
    const { response, error, loading } = useFetch('/api/transactions/' + txnID, { normalize: transactionSplits });

    if (loading) {
        return (
            <>
                <Header back_visibility="visible" title="Transaction details"></Header>
                <Spinner />
            </>
        );
    }
    if (error) {
        return <div className="error">{error}</div>;
    }

    return (
        <>
            <Header back_visibility="visible" title="Transaction details"></Header>
            <Box sx={{ p: 2, pb: 8 }}>
                {response.map(item => (
                    <Box key={item.key} sx={{ mb: 2 }}>
                        <Typography variant="h6" component="div" align="center" gutterBottom>
                            {item.description}
                        </Typography>
                        <Typography variant="subtitle1" component="div" align="left" gutterBottom>
                            From: {item.sourceName} <br />
                            To: {item.destinationName} <br />
                            Date: <FriendlyDate date={item.date} /> <br />
                            Amount: ${item.amount.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })} <br />
                            Category: {item.categoryName}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </>
    );
}

