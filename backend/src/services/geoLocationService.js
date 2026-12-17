import { isIP } from 'node:net';

// Return an empty location when an IP cannot be geolocated.
function emptyLocation() {
    return {
        country: null,
        city: null
    };
}

// Normalize IPv4-mapped IPv6 addresses.
function normalizeIP(ip) {
    return String(ip || '')
        .trim()
        .replace(/^::ffff:/i, '')
        .replace(/^\[|\]$/g, '');
}

// Check whether an IP is private, loopback or otherwise unsuitable.
function isPrivateIP(ip) {
    const version = isIP(ip);

    if (version === 0) return true;

    if (version === 4) {
        const parts = ip.split('.').map(Number);
        const [a, b] = parts;

        return (
            a === 0 ||
            a === 10 ||
            a === 127 ||
            (a === 169 && b === 254) ||
            (a === 172 && b >= 16 && b <= 31) ||
            (a === 192 && b === 168) ||
            a >= 224
        );
    }

    const lower = ip.toLowerCase();

    return (
        lower === '::1' ||
        lower === '::' ||
        lower.startsWith('fc') ||
        lower.startsWith('fd') ||
        lower.startsWith('fe8') ||
        lower.startsWith('fe9') ||
        lower.startsWith('fea') ||
        lower.startsWith('feb')
    );
}

// Provider A: ip-api.com
async function getLocationFromProviderA(ip) {
    const url =
        `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,city`;

    const response = await fetch(url, {
        signal: AbortSignal.timeout(4000)
    });

    if (!response.ok) {
        throw new Error('Provider A request failed');
    }

    const data = await response.json();

    if (data.status !== 'success') {
        throw new Error('Provider A could not locate IP');
    }

    return {
        country: data.country || null,
        city: data.city || null
    };
}

// Provider B: ipapi.co
async function getLocationFromProviderB(ip) {
    const url =
        `https://ipapi.co/${encodeURIComponent(ip)}/json/`;

    const response = await fetch(url, {
        signal: AbortSignal.timeout(4000)
    });

    if (!response.ok) {
        throw new Error('Provider B request failed');
    }

    const data = await response.json();

    if (data.error) {
        throw new Error('Provider B could not locate IP');
    }

    return {
        country: data.country_name || null,
        city: data.city || null
    };
}

// Main geolocation function with fallback.
export async function getGeoLocation(ip) {
    const normalizedIP = normalizeIP(ip);

    if (isPrivateIP(normalizedIP)) {
        return emptyLocation();
    }

    // Try Provider A first.
    try {
        const location = await getLocationFromProviderA(normalizedIP);

        console.log('Geolocation successful: Provider A');

        return location;
    } catch (error) {
        console.warn('Provider A failed:', error.message);
    }

    // Try Provider B if Provider A fails.
    try {
        const location = await getLocationFromProviderB(normalizedIP);

        console.log('Geolocation successful: Provider B');

        return location;
    } catch (error) {
        console.warn('Provider B failed:', error.message);
    }

    // Geolocation failure must never block a valid submission.
    console.warn('Both geolocation providers failed');

    return emptyLocation();
}