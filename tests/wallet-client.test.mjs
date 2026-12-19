import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source = readFileSync(new URL('../src/services/walletClient.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { getWalletBalance } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
function setup() {
  const store = new Map([['token', 'old'], ['user', '{}']]);
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k) };
  const events = [];
  globalThis.window = { dispatchEvent: e => events.push(e.type) };
  return { store, events };
}
test('expired customer session is cleared', async () => {
  const { store, events } = setup();
  globalThis.fetch = async () => Response.json({ error: 'Please sign in again' }, { status: 401 });
  await assert.rejects(getWalletBalance(), /sign in/);
  assert.equal(store.has('token'), false);
  assert.deepEqual(events, ['customer-session-expired']);
});
test('concurrent balance requests share one request', async () => {
  setup();
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json({ total_balance: 42, pending_balance: 0 }); };
  const [a, b] = await Promise.all([getWalletBalance(), getWalletBalance()]);
  assert.equal(calls, 1); assert.equal(a.total_balance, '42.00'); assert.deepEqual(a, b);
});
test('an old response cannot clear a newer login', async () => {
  const { store, events } = setup();
  globalThis.fetch = async () => { store.set('token', 'new'); return Response.json({ error: 'Please sign in again' }, { status: 401 }); };
  await assert.rejects(getWalletBalance());
  assert.equal(store.get('token'), 'new'); assert.deepEqual(events, []);
});
