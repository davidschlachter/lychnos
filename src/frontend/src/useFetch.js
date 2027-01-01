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
        setData(previous => ({ ...previous, error: null, loading: true }));
        fetch(requestUrl, {
            method,
            headers: {
                "Content-Type": "application/json",
            },
            body,
        })
            .then(res => {
                if (!res.ok) {
                    return Promise.reject(res);
                }
                return res.json();
            })
            .then(result => {
                setData({
                    response: result,
                    error: false,
                    loading: false,
                });
            })
            .catch(error => {
                var error_message = `Status ${error.status} (${error.statusText})`;
                if (typeof error.text === "function") {
                    error.text().then(textError => {
                        error_message += `; Message: ${textError}`;
                        setData({
                            response: null,
                            error: error_message,
                            loading: false,
                        });
                    }).catch(genericError => {
                        setData({
                            response: null,
                            error: `Parsing error message: ${genericError}`,
                            loading: false,
                        });
                    });
                } else {
                    setData({
                        response: null,
                        error: error_message += `; Fetch error: ${error}`,
                        loading: false,
                    });
                }
            });
    }, [requestUrl, method, body]);

    return data;
}
