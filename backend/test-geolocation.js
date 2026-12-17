import { getGeoLocation } from './src/services/geoLocationService.js';

const originalFetch = global.fetch;

async function runTest(name, mockFetch) {
    global.fetch = mockFetch;

    const result = await getGeoLocation('8.8.8.8');

    console.log(`\n${name}`);
    console.log(result);
}

try {
    // Test 1: Provider A succeeds
    await runTest('TEST 1: Provider A success', async() => ({
        ok: true,
        json: async() => ({
            status: 'success',
            country: 'United States',
            city: 'Mountain View'
        })
    }));

    // Test 2: Provider A fails, Provider B succeeds
    await runTest('TEST 2: Provider B fallback', async(url) => {
        if (url.includes('ip-api.com')) {
            return { ok: false };
        }

        return {
            ok: true,
            json: async() => ({
                country_name: 'United States',
                city: 'Mountain View'
            })
        };
    });

    // Test 3: Both providers fail
    await runTest('TEST 3: Both providers fail', async() => ({
        ok: false
    }));

} finally {
    global.fetch = originalFetch;
}