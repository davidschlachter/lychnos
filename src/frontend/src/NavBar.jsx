import Paper from '@mui/material/Paper';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import AlignHorizontalLeftIcon from '@mui/icons-material/AlignHorizontalLeft';
import AddBoxIcon from '@mui/icons-material/AddBox';
import ListAltIcon from '@mui/icons-material/ListAlt';
import {
    Link,
    matchPath,
    useLocation,
} from 'react-router-dom';

export default function NavBar() {
    const { pathname } = useLocation();
    const currentPage = ['/newTxn', '/txns', '/'].find(path => matchPath(path, pathname));

    return (
        <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3} style={{zIndex: 3}}>
            <BottomNavigation
                value={currentPage}
                showLabels
            >
                <BottomNavigationAction label="Summary" icon={<AlignHorizontalLeftIcon />} value="/" to="/" component={Link} />
                <BottomNavigationAction label="New Txn" icon={<AddBoxIcon />} value="/newTxn" to="/newTxn" component={Link} />
                <BottomNavigationAction label="Txns" icon={<ListAltIcon />} value="/txns" to="/txns" component={Link} />
            </BottomNavigation >
        </Paper >
    );
}
