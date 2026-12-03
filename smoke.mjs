import assert from 'node:assert/strict';

const origins = process.argv.slice(2);
if (origins.length !== 2) throw new Error('Usage: node smoke.mjs OLD_ORIGIN NEW_ORIGIN');

const cases = [
  ['/healthz', 200, { status: 'ok' }],
  ['/api/catalog/demo-1', 200, { id: 'demo-1', currency: 'USD', amountCents: 1250 }],
  ['/api/catalog/missing', 404, { error: 'not_found' }],
];
for (const value of origins) {
  const origin = new URL(value);
  assert.match(origin.protocol, /^https?:$/);
  assert.equal(origin.username + origin.password, '');
  for (const [path, status, expected] of cases) {
    const response = await fetch(new URL(path, origin), {
      redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, status, `${origin.origin}${path}`);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/);
    const body = await response.json();
    // Gregale answers the public health path at its edge and adds `source: 'edge'`,
    // so only the catalog routes are compared exactly.
    if (path === '/healthz') assert.equal(body.status, expected.status);
    else assert.deepEqual(body, expected);
  }
  console.log(`${origin.origin}: health, exact catalog result, and unknown-item 404 passed`);
}
