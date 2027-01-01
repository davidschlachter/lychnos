import { useState, useEffect, useMemo } from "react";
import fetchJson from "./fetchJson";

const queryString = (params) =>
    Object.keys(params)
        .map((key) => `${key}=${params[key]}`)
        .join("&");

function createUrl(url, queryOptions) {
    if (Object.keys(queryOptions).length > 0) {
        return url + "?" + queryString(queryOptions);
    } else {
        return url;
    }

}

export default function useFetch(url, options = {}) {
    const requestUrl = createUrl(url, options.query ?? {});
    const method = options.method || "GET";
    const body = method === "GET" ? undefined : JSON.stringify(options.body);

    const request = useMemo(() => ({ requestUrl, method, body }), [requestUrl, method, body]);
    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const response = await fetchJson(request.requestUrl, {
                    method: request.method,
                    headers: { "Content-Type": "application/json" },
                    body: request.body,
                    signal,
                });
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
