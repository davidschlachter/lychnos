// Use local calendar days for form defaults and transaction searches.
export function localDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

export function transactionRange(params, today) {
    const earlier = new Date(today);
    earlier.setDate(earlier.getDate() - 30);
    return {
        start: params.get('start') ?? localDate(earlier),
        end: params.get('end') ?? localDate(today),
    };
}

export function elapsedPercent({ start, end }, now) {
    const from = Date.parse(start);
    const duration = Date.parse(end) - from;
    if (duration <= 0) return 0;
    return Math.min(100, Math.max(0, (now - from) / duration * 100));
}

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const monthName = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });

export function friendlyDate(value) {
    // Date-only values represent a calendar day, not midnight in UTC.
    return shortDate.format(new Date(value.length === 10 ? value + 'T00:00:00' : value));
}

export function reportMonth({ start, end }) {
    // Match the link to the calendar dates in the reporting period's own time zone.
    const first = start.slice(0, 10);
    const last = end.slice(0, 10);
    return {
        label: monthName.format(new Date(first)),
        query: new URLSearchParams({ start: first, end: last }).toString(),
    };
}
