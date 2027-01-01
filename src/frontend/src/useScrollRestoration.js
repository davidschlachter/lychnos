import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function useScrollRestoration(ready) {
    const { pathname, search } = useLocation();
    const key = `lychnos:scroll:${pathname}${search}`;

    useLayoutEffect(() => {
        // The loading spinner may be too short to scroll to the saved position.
        if (!ready) return;
        const position = sessionStorage.getItem(key);
        if (position === null) return;
        window.scrollTo(0, Number(position));
        sessionStorage.removeItem(key);
    }, [key, ready]);

    if (!ready) return undefined;

    return function rememberScrollPosition(event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        sessionStorage.setItem(key, String(window.scrollY));
    };
}
