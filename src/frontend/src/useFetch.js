import { useState, useEffect, useMemo } from "react";
import { get } from './api';

export default function useFetch({ url, normalize }) {
    const request = useMemo(() => ({ url, normalize }), [url, normalize]);
    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const response = await get(request, signal);
                if (!signal.aborted) {
                    setResult({ request, data: { response, error: false, loading: false } });
                }
            } catch (error) {
                if (signal.aborted) return;
                const message = error?.message || String(error);
                setResult({ request, data: { response: null, error: message, loading: false } });
            }
        }

        load();
        return () => controller.abort();
    }, [request]);

    // A new render can precede cleanup of the previous request.
    return result?.request === request
        ? result.data
        : { response: null, error: false, loading: true };
}
