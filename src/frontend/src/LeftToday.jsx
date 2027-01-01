import './LeftToday.css';
import { dailyBalance } from './budget';

const classes = {
    okay: 'budgetStatusOkay',
    caution: 'budgetStatusCaution',
    danger: 'budgetStatusDanger',
    exceeded: 'budgetStatusExceedExpectations',
};

export default function LeftToday({ actual, budgetted, timeSpent }) {
    const { ahead, status, difference } = dailyBalance(actual, budgetted, timeSpent);
    return <span className={classes[status]}>{ahead && '−'}{difference}</span>;
}
