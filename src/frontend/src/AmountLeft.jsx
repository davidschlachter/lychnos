import { useTheme } from '@mui/material/styles';
import { monthlyRemaining } from './budget';

export default function AmountLeft({ amount, sum, timeSpent }) {
    const theme = useTheme();
    const { value, reachedIncomeGoal, overspent } = monthlyRemaining(amount, sum, timeSpent);
    const color = reachedIncomeGoal ? '#a2ff00' : overspent ? '#ff5e00' : theme.palette.text.primary;
    return <span style={{ color }}>{reachedIncomeGoal ? '✅' : Math.round(value)}</span>;
}
