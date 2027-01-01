export async function request(url, options) {
    const result = await fetch(url, options);
    if (!result.ok) {
        const message = await result.text();
        throw new Error(`Status ${result.status} (${result.statusText}); Message: ${message}`);
    }
    return result;
}

export default async function fetchJson(url, options, normalize) {
    const result = await request(url, options);
    const data = await result.json();
    if (data?.error) throw new Error(String(data.error));
    return normalize ? normalize(data) : data;
}
