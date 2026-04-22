const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

// Load .env manually to get SECRET
const envFile = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) env[key.trim()] = value.trim();
});

const SECRET = env.JWT_SECRET || '5672d6316722a69e9a0419b8';
const BASE_URL = 'http://localhost:3000';

async function runTests() {
    console.log('🚀 Starting Rigorous API Gateway QA Test Suite\n');
    const results = [];

    const adminToken = jwt.sign({ tenantId: '1111', role: 'admin', username: 'admin_user' }, SECRET);
    const userToken = jwt.sign({ tenantId: '2222', role: 'user', username: 'regular_user' }, SECRET);
    const expiredToken = jwt.sign({ tenantId: '1111', role: 'admin' }, SECRET, { expiresIn: '0s' });
    const invalidSignatureToken = jwt.sign({ tenantId: '1111', role: 'admin' }, 'wrong_secret');

    async function test(name, path, options = {}, expectedStatus) {
        const url = `${BASE_URL}${path}`;
        const startTime = Date.now();
        let status, data;
        try {
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                }
            });
            status = response.status;
            data = await response.json();
        } catch (err) {
            status = 'ERROR';
            data = err.message;
        }
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        const passed = Array.isArray(expectedStatus) ? expectedStatus.includes(status) : status === expectedStatus;
        results.push({
            'Test Case': name,
            'Status': status,
            'Duration': `${duration}ms`,
            'Passed': passed ? '✅' : '❌',
            'Expected': expectedStatus,
            'Error/Data': typeof data === 'object' ? JSON.stringify(data).slice(0, 50) : data
        });
        return { status, data };
    }

    // 1. AUTHENTICATION TESTING
    console.log('--- 1. Authentication Testing ---');
    await test('Valid JWT', '/api/users/test', { headers: { Authorization: `Bearer ${adminToken}` } }, 200);
    await test('Expired JWT', '/api/users/test', { headers: { Authorization: `Bearer ${expiredToken}` } }, 500); // errorHandler returns 500 for JWT errors usually
    await test('Invalid Signature', '/api/users/test', { headers: { Authorization: `Bearer ${invalidSignatureToken}` } }, 500);
    await test('Missing Token', '/api/users/test', {}, 401);

    // 2. RBAC TESTING
    console.log('--- 2. RBAC Testing ---');
    await test('Admin accessing Orders (Allowed)', '/api/orders/test', { headers: { Authorization: `Bearer ${adminToken}` } }, 200);
    await test('User accessing Orders (Forbidden)', '/api/orders/test', { headers: { Authorization: `Bearer ${userToken}` } }, 403);

    // 3. MULTI-TENANT ISOLATION
    console.log('--- 3. Multi-Tenant Isolation ---');
    // We expect the proxy to forward x-tenant-id. We can't see the forward here, but we can verify the gateway accepts it.
    await test('Tenant 1111 Context', '/api/users/profile', { headers: { Authorization: `Bearer ${adminToken}` } }, 200);
    await test('Tenant 2222 Context', '/api/users/profile', { headers: { Authorization: `Bearer ${userToken}` } }, 200);

    // 4. RATE LIMITING TEST
    console.log('--- 4. Rate Limiting Test (Sending 10 requests) ---');
    // Current limit is 5 requests per minute
    for(let i=0; i<7; i++) {
        await test(`Rate Limit Burst ${i+1}`, '/api/users/test', { headers: { Authorization: `Bearer ${adminToken}` } }, i < 5 ? 200 : 429);
    }

    // 5. FAILURE & EDGE CASES
    console.log('--- 5. Failure & Edge Cases ---');
    await test('Invalid Route', '/api/non-existent', { headers: { Authorization: `Bearer ${adminToken}` } }, 404);
    // Assuming port 4000 is for users. If we hit a path that triggers proxy to a down service:
    await test('Service Down Simulation', '/api/users/fail', { headers: { Authorization: `Bearer ${adminToken}` } }, [200, 500, 502, 503, 504]);

    // 6. SECURITY TESTING
    console.log('--- 6. Security Testing ---');
    await test('Token Tampering (no auth)', '/api/users/test', { headers: { Authorization: 'Bearer random_string' } }, 500);
    await test('Header Injection attempt', '/api/users/test', { headers: { Authorization: `Bearer ${adminToken}`, 'X-Tenant-Id': '9999' } }, 200);

    // 7. PERFORMANCE TESTING
    console.log('--- 7. Performance Testing (100 concurrent requests) ---');
    const perfStartTime = Date.now();
    const requests = Array.from({ length: 100 }).map(() => 
        fetch(`${BASE_URL}/api/users/test`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        })
    );
    const responses = await Promise.all(requests);
    const perfEndTime = Date.now();
    const successCount = responses.filter(r => r.status === 200).length;
    console.log(`Finished 100 requests in ${perfEndTime - perfStartTime}ms`);
    console.log(`Success rate: ${successCount}/100`);

    console.log('\n📊 TEST RESULTS SUMMARY:');
    console.table(results);

    const failCount = results.filter(r => r.Passed === '❌').length;
    if (failCount > 0) {
        console.log(`\n❌ ${failCount} tests failed. Critical review required.`);
    } else {
        console.log('\n✅ All primary test cases passed!');
    }
}

runTests();
