import test from 'node:test';
import assert from 'node:assert/strict';
import { gatewayConfig, allowedRequest } from '../server/supportGatewayProxy.mjs';
test('private support requests require same origin and tab key',()=>{
  const config=gatewayConfig({SUPPORT_GATEWAY_URL:'https://gateway.example',SUPPORT_GATEWAY_SECRET:'a'.repeat(64),
    SUPPORT_SITE_ORIGINS:'https://dzd-marketing.site'});
  const req={method:'POST',headers:{host:'dzd-marketing.site',origin:'https://dzd-marketing.site',
    'content-type':'application/json','x-dzd-tab':'b'.repeat(64)}};
  assert.equal(allowedRequest(req,'/api/chat',config),true);
  req.headers.origin='https://evil.example';
  assert.equal(allowedRequest(req,'/api/chat',config),false);
});
