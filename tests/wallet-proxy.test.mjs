import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../api/wallet.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { default: handler } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
process.env.BILLING_API_TOKEN = 'test-secret';

async function request(action, method, body, headers = {}) {
  const bytes = body ? Buffer.from(body) : Buffer.alloc(0);
  const req = { method, query: { action }, headers,
    async *[Symbol.asyncIterator]() { if (bytes.length) yield bytes; } };
  const res = { code: 200, setHeader() {}, status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
  await handler(req, res);
  return res;
}

test('wallet proxy authenticates and binds requests to the verified user', async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/account/profile')) return Response.json({ uid: 'verified-user', email: 'test@example.invalid' });
    return Response.json({ total_balance: 42, pending_balance: 0 });
  };
  let res = await request('balance', 'GET');
  assert.equal(res.code, 401); assert.equal(calls.length, 0);
  res = await request('balance', 'GET', null, { authorization: 'Bearer test.jwt' });
  assert.equal(res.code, 200); assert.equal(res.data.total_balance, 42);
  assert.match(calls[1].url, /userId=verified-user$/);
  assert.equal(calls[1].options.headers.Authorization, 'Bearer test-secret');
  res = await request('refund', 'POST', '{}', { authorization: 'Bearer test.jwt' });
  assert.equal(res.code, 405);
});

test('deposit replaces client-supplied identity', async () => {
  const form = new FormData();
  form.set('userId', 'other-user'); form.set('email', 'other@example.invalid'); form.set('amount', '12.50');
  form.set('receipt', new Blob(['test'], { type: 'image/png' }), 'receipt.png');
  const encoded = new Request('https://example.invalid', { method: 'POST', body: form });
  const bytes = await encoded.arrayBuffer();
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/account/profile')) return Response.json({ uid: 'verified-user', email: 'test@example.invalid' });
    assert.match(url, /\/submit-deposit$/);
    assert.equal(options.body.get('userId'), 'verified-user');
    assert.equal(options.body.get('email'), 'test@example.invalid');
    return Response.json({ success: true });
  };
  const res = await request('deposit', 'POST', bytes, {
    authorization: 'Bearer test.jwt', 'content-type': encoded.headers.get('content-type')
  });
  assert.equal(res.code, 200);
});

test('PayPal capture uses verified identity and rejects invalid IDs', async () => {
  let sent;
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/account/profile')) return Response.json({ uid: 'verified-user' });
    sent = JSON.parse(options.body);
    return Response.json({ paymentRecord: { status: 'COMPLETED' } });
  };
  const headers = { authorization: 'Bearer test.jwt' };
  assert.equal((await request('paypal-capture', 'POST', '{"orderId":"ORDER123","userId":"other"}', headers)).code, 200);
  assert.equal(sent.userId, 'verified-user');
  assert.equal((await request('paypal-capture', 'POST', '{"orderId":"../bad"}', headers)).code, 400);
});

test('upstream failures do not invalidate a customer session', async () => {
  const headers = { authorization: 'Bearer test.jwt' };
  globalThis.fetch = async () => new Response(null, { status: 503 });
  assert.equal((await request('balance', 'GET', null, headers)).code, 502);
  globalThis.fetch = async url => url.endsWith('/account/profile')
    ? Response.json({ uid: 'verified-user' })
    : new Response(null, { status: 401 });
  const result = await request('balance', 'GET', null, headers);
  assert.equal(result.code, 502);
  assert.equal(result.data.error, 'Billing request failed');
});
