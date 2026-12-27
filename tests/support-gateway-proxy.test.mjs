import test from 'node:test';
import assert from 'node:assert/strict';
import { gatewayConfig, allowedRequest } from '../server/supportGatewayProxy.mjs';
const config = gatewayConfig({SUPPORT_GATEWAY_URL:'https://gateway.example',
  SUPPORT_GATEWAY_SECRET:'a'.repeat(64), SUPPORT_SITE_ORIGINS:'https://dzd-marketing.site'});
const req = (method, extra = {}) => ({method,headers:{host:'dzd-marketing.site',origin:'https://dzd-marketing.site',
  'content-type':'application/json','x-dzd-tab':'b'.repeat(64),...extra}});
test('gateway configuration fails closed', () => {
  for (const env of [{}, {SUPPORT_GATEWAY_URL:'http://gateway.example',SUPPORT_GATEWAY_SECRET:'a'.repeat(64)},
    {SUPPORT_GATEWAY_URL:'https://gateway.example/path',SUPPORT_GATEWAY_SECRET:'a'.repeat(64)}])
    assert.throws(() => gatewayConfig(env));
});
test('only same-origin requests with a tab capability reach the gateway', () => {
  assert.equal(allowedRequest(req('POST'),'/api/chat',config),true);
  assert.equal(allowedRequest(req('POST',{origin:'https://evil.example'}),'/api/chat',config),false);
  assert.equal(allowedRequest(req('POST',{'x-dzd-tab':''}),'/api/chat',config),false);
  assert.equal(allowedRequest(req('POST'),'/api/support/unknown',config),false);
  assert.equal(allowedRequest(req('GET',{origin:undefined,'sec-fetch-site':'same-origin'}),'/api/support/status',config),true);
  assert.equal(allowedRequest(req('GET',{origin:undefined,'sec-fetch-site':'cross-site'}),'/api/support/status',config),false);
  assert.equal(allowedRequest(req('GET'),'/api/chat',config),false);
});

test('forwards only the Vercel client IP and keeps the gateway key server-side',async()=>{
  const {forwardSupport}=await import('../server/supportGatewayProxy.mjs');
  const {Writable}=await import('node:stream');
  const saved={...process.env}, fetchBefore=globalThis.fetch;
  Object.assign(process.env,{SUPPORT_ENABLED:'true',SUPPORT_GATEWAY_URL:'https://gateway.example',
    SUPPORT_GATEWAY_SECRET:'a'.repeat(64),SUPPORT_SITE_ORIGINS:'https://dzd-marketing.site'});
  const makeRes=()=>{
    const chunks=[];
    const res=new Writable({write(chunk,_enc,cb){chunks.push(chunk);cb()}});
    res.setHeader=()=>{}; res.status=n=>{res.code=n;return res};
    res.json=data=>{res.data=data;return res};
    return res;
  };
  try {
    let calls=0;
    globalThis.fetch=async(url,opts)=>{
      calls++; assert.equal(String(url),'https://gateway.example/api/chat');
      assert.equal(opts.headers['X-DzD-Client-IP'],'192.0.2.10');
      assert.equal(opts.headers['X-DzD-Gateway-Key'],'a'.repeat(64));
      assert.equal(opts.headers.Authorization,undefined);
      return new Response('data: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
    };
    const request=req('POST',{'x-vercel-forwarded-for':'192.0.2.10','x-dzd-client-ip':'192.0.2.99'});
    request.body={messages:[{role:'user',parts:[{type:'text',text:'Hello'}]}]};
    const response=makeRes(); await forwardSupport(request,response,'/api/chat');
    assert.equal(response.code,200); assert.equal(calls,1);
    delete request.headers['x-vercel-forwarded-for'];
    const rejected=makeRes(); await forwardSupport(request,rejected,'/api/chat');
    assert.equal(rejected.code,503); assert.equal(calls,1);
  } finally {
    globalThis.fetch=fetchBefore;
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env,saved);
  }
});
