import './FillBar.css';
import { useTheme } from '@mui/material/styles';
import { budgetProgress } from './budget';

const colors = { okay: '#a2ff00', caution: '#ffdd00', danger: '#ff5e00' };

export default function FillBar({ amount, sum, now }) {
    const theme = useTheme();
    const backgroundColor = theme.palette.mode === 'dark' ? '#42484d' : '#e3f2fd';
    const { width, height, status } = budgetProgress(amount, sum, now);

    return (
        <div className="fillBar" style={{ backgroundColor, height }}>
            <div className="filled" style={{ width: width + '%', backgroundColor: colors[status], height }} />
            <div className="nowLine" style={{
                left: now + '%', width: 2, position: 'relative', backgroundColor: 'black', top: -height, height,
            }} />
        </div>
    );
}
