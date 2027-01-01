import { useState, useEffect } from "react";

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

    const [data, setData] = useState({
        response: null,
        error: false,
        loading: true,
    });

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            setData({ response: null, error: false, loading: true });
            try {
                const result = await fetch(requestUrl, {
                    method,
                    headers: { "Content-Type": "application/json" },
                    body,
                    signal,
                });
                if (!result.ok) {
                    const message = await result.text();
                    throw new Error(`Status ${result.status} (${result.statusText}); Message: ${message}`);
                }
                const response = await result.json();
                if (!signal.aborted) setData({ response, error: false, loading: false });
            } catch (error) {
                if (!signal.aborted) {
                    setData({ response: null, error: error.message || String(error), loading: false });
                }
            }
        }

        load();
        return () => controller.abort();
    }, [requestUrl, method, body]);

    return data;
}
