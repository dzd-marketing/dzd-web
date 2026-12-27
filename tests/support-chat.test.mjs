import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
test('retired pairing endpoint is unavailable',async()=>{
  const js=ts.transpileModule(readFileSync(new URL('../api/support-chat.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
  const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  const res={setHeader(){},status(n){this.code=n;return this},json(){return this}};
  handler({method:'POST'},res); assert.equal(res.code,410);
});
