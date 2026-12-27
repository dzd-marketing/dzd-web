import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../api/support-pin.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { default: handler } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

async function request(method, authorization, body) {
  const req = { method, headers: { authorization }, body };
  const res = { code: 200, headers: {}, setHeader(k,v) { this.headers[k] = v; },
    status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
  await handler(req, res);
  return res;
}
const auth = 'Bearer test.valid.token.123456789';

test('requires authentication and only allows issue/revoke', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('unexpected'); };
  assert.equal((await request('POST')).code, 401);
  assert.equal((await request('GET', auth)).code, 405);
  assert.equal(calls, 0);
});

test('forwards only the customer token and returns only the PIN and expiry', async () => {
  const expiresAt = new Date(Date.now() + 300000).toISOString();
  globalThis.fetch = async (url, options) => {
    assert.match(String(url), /\/api\/support\/pin$/);
    assert.equal(options.headers.Authorization, auth);
    assert.equal(options.body, undefined);
    assert.equal(options.redirect, 'error');
    return Response.json({ pin: '7K3M9P4RX6T2', expiresAt, uid: 'private' });
  };
  const res = await request('POST', auth, { userId: 'someone-else' });
  assert.equal(res.code, 200);
  assert.deepEqual(res.data, { pin: '7K3M9P4RX6T2', expiresAt });
  assert.match(res.headers['Cache-Control'], /no-store/);
});

test('revokes and fails closed on unavailable or malformed responses', async () => {
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.method, 'DELETE');
    return new Response(null, { status: 204 });
  };
  assert.deepEqual((await request('DELETE', auth)).data, { success: true });
  globalThis.fetch = async () => Response.json({ pin: 'bad', expiresAt: 'never' });
  assert.equal((await request('POST', auth)).code, 502);
  globalThis.fetch = async () => new Response(null, { status: 429 });
  assert.equal((await request('POST', auth)).code, 429);
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal((await request('POST', auth)).code, 503);
});
