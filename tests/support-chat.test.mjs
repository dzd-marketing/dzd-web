import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
test('retired pairing endpoint is unavailable',async()=>{
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
  assert.ok(config.rewrites.some(r=>r.source==='/api/support-chat' && r.destination==='/api/support/retired'));
  const source=readFileSync(new URL('../api/support/[action].ts',import.meta.url),'utf8')
    .replace("'../../server/supportGatewayProxy.mjs'",JSON.stringify(new URL('../server/supportGatewayProxy.mjs',import.meta.url).href));
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
  const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  const res={setHeader(){},status(n){this.code=n;return this},json(){return this}};
  handler({method:'POST',query:{action:'retired'}},res); assert.equal(res.code,410);
});
