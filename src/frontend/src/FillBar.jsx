import './FillBar.css';
import { useTheme } from '@mui/material/styles';
import { budgetProgress } from './budget';

const colors = { okay: '#a2ff00', caution: '#ffdd00', danger: '#ff5e00' };

export default function FillBar({ budget, actual, percentElapsed }) {
    const theme = useTheme();
    const backgroundColor = theme.palette.mode === 'dark' ? '#42484d' : '#e3f2fd';
    const { width, height, status } = budgetProgress(budget, actual, percentElapsed);

    return (
        <div className="fillBar" style={{ backgroundColor, height }}>
            <div className="filled" style={{ width: width + '%', backgroundColor: colors[status], height }} />
            <div className="nowLine" style={{
                left: percentElapsed + '%', width: 2, position: 'relative', backgroundColor: 'black', top: -height, height,
            }} />
        </div>
    );
}
