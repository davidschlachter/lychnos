import { useState } from 'react';

// Capture a consistent clock value for this page visit.
export default function useToday() {
    const [today] = useState(() => new Date());
    return today;
}
