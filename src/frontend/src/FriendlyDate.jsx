import { friendlyDate } from './dates';

export default function FriendlyDate({ date }) {
    return <span>{friendlyDate(date)}</span>;
}
