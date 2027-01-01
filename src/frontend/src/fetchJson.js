export default async function fetchJson(url, options) {
    const result = await fetch(url, options);
    if (!result.ok) {
        const message = await result.text();
        throw new Error(`Status ${result.status} (${result.statusText}); Message: ${message}`);
    }
    return result.json();
}
