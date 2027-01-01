import './LeftToday.css';
import { dailyBalance } from './budget';

const classes = {
    okay: 'budgetStatusOkay',
    caution: 'budgetStatusCaution',
    danger: 'budgetStatusDanger',
    exceeded: 'budgetStatusExceedExpectations',
};

export default function LeftToday({ actual, budget, percentElapsed }) {
    const { ahead, status, difference } = dailyBalance(actual, budget, percentElapsed);
    const rounded = Math.round(difference);
    return <span className={classes[status]}>{ahead && rounded > 0 && '−'}{rounded}</span>;
}
