export default async function fetchJson(url, options, normalize) {
    const result = await fetch(url, options);
    if (!result.ok) {
        const message = await result.text();
        throw new Error(`Status ${result.status} (${result.statusText}); Message: ${message}`);
    }
    const data = await result.json();
    if (data?.error) throw new Error(String(data.error));
    return normalize ? normalize(data) : data;
}
