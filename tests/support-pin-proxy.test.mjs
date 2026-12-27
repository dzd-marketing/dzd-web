import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const js=ts.transpileModule(readFileSync(new URL('../api/support-pin.ts',import.meta.url),'utf8'),
  {compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
async function call(method,authorization) {
  const req={method,headers:{authorization},body:{userId:'ignored'}};
  const res={code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},
    json(data){this.data=data;return this}};
  await handler(req,res); return res;
}
test('requires authenticated customer',async()=>{
  let calls=0; globalThis.fetch=async()=>{calls++;throw Error()};
  assert.equal((await call('POST')).code,401); assert.equal(calls,0);
});
test('issues a direct PIN without pairing and only returns PIN fields',async()=>{
  const expiresAt=new Date(Date.now()+300000).toISOString();
  globalThis.fetch=async(url,opts)=>{
    assert.match(String(url),/\/api\/support\/direct-pin$/);
    assert.equal(opts.headers.Authorization,'Bearer test.valid.token.123456789');
    assert.equal(opts.body,undefined);
    return Response.json({pin:'7K3M9P4RX6T2',expiresAt,uid:'private'});
  };
  const r=await call('POST','Bearer test.valid.token.123456789');
  assert.equal(r.code,200); assert.deepEqual(r.data,{pin:'7K3M9P4RX6T2',expiresAt});
});
test('rejects malformed PIN and handles revocation',async()=>{
  globalThis.fetch=async()=>Response.json({pin:'bad',expiresAt:'bad'});
  assert.equal((await call('POST','Bearer test.valid.token.123456789')).code,502);
  globalThis.fetch=async()=>new Response(null,{status:204});
  assert.deepEqual((await call('DELETE','Bearer test.valid.token.123456789')).data,{success:true});
});
