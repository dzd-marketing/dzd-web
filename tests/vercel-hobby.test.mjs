import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const ignored = readFileSync(new URL('.vercelignore', root), 'utf8').split('\n')
  .filter(line => line.startsWith('/')).map(line => line.slice(1));
function entries(dir) {
  return readdirSync(resolve(root.pathname, dir), {withFileTypes:true}).flatMap(item =>
    item.isDirectory() ? entries(dir + '/' + item.name) : [dir + '/' + item.name]);
}
test('function entries fit the Hobby limit in this snapshot', () => {
  const functions = entries('api').filter(p => /\.(?:ts|js|mjs)$/.test(p) && !ignored.includes(p));
  assert.equal(functions.length, 11);
  assert.ok(functions.length <= 12);
});
test('retired routes are excluded and rewritten to the 410 dispatcher', async () => {
  const config = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8'));
  for (const name of ['get-tickets','reply-ticket','send-ticket','support-chat']) {
    assert.ok(ignored.includes('api/' + name + '.ts'));
    assert.ok(config.rewrites.some(r => r.source === '/api/' + name && r.destination === '/api/support/retired'));
  }
  const source = readFileSync(new URL('api/support/[action].ts', root), 'utf8')
    .replace("'../../server/supportGatewayProxy.mjs'", JSON.stringify(new URL('server/supportGatewayProxy.mjs', root).href));
  const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
  const {default:handler} = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
  const res = {status(n){this.code=n;return this},setHeader(){},json(body){this.body=body;return this}};
  await handler({query:{action:'retired'}},res);
  assert.equal(res.code,410);
});
