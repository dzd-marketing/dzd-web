import { Readable } from 'node:stream';
import { isIP } from 'node:net';
import { pipeline } from 'node:stream/promises';

const TAB = /^[a-f0-9]{64}$/;
const actions = new Set(['status','contact','verify','disconnect','ticket']);

export function gatewayConfig(env = process.env) {
  const url = new URL(env.SUPPORT_GATEWAY_URL || '');
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['/','/support-gateway/'].includes(url.pathname) || url.search || url.hash ||
      !/^[a-f0-9]{64}$/i.test(env.SUPPORT_GATEWAY_SECRET || '')) throw new Error('Invalid gateway configuration');
  const origins = (env.SUPPORT_SITE_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!origins.length || origins.some(x => { try { const u = new URL(x); return u.protocol !== 'https:' || u.origin !== x; } catch { return true; } }))
    throw new Error('Invalid site origins');
  return { url, secret:env.SUPPORT_GATEWAY_SECRET, origins };
}

export function allowedRequest(req, path, config) {
  const action = path.startsWith('/api/support/') ? path.slice('/api/support/'.length) : null;
  const method = String(req.method || '').toUpperCase();
  if (path === '/api/chat' ? method !== 'POST' :
      !action || !actions.has(action) || (action === 'status' ? method !== 'GET' : method !== 'POST')) return false;
  if (!TAB.test(String(req.headers['x-dzd-tab'] || ''))) return false;
  const origin = req.headers.origin;
  const host = String(req.headers.host || '').toLowerCase();
  const matches = typeof origin === 'string' && config.origins.includes(origin) && new URL(origin).host.toLowerCase() === host;
  if (method === 'GET') return matches || (req.headers['sec-fetch-site'] === 'same-origin' &&
    config.origins.some(x => new URL(x).host.toLowerCase() === host));
  return matches && /^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type'] || ''));
}

export async function forwardSupport(req, res, path) {
  res.setHeader('Cache-Control','private, no-store, no-transform');
  res.setHeader('Pragma','no-cache');
  if (process.env.SUPPORT_ENABLED !== 'true') return res.status(503).json({error:'Support is not enabled.'});
  let config;
  try { config = gatewayConfig(); } catch { return res.status(503).json({error:'Support is not configured.'}); }
  if (!allowedRequest(req, path, config)) return res.status(403).json({error:'Request not allowed.'});
  let body;
  if (req.method === 'POST') {
    try { body = JSON.stringify(req.body); } catch { return res.status(400).json({error:'Invalid request.'}); }
    if (!body || Buffer.byteLength(body) > 240 * 1024) return res.status(413).json({error:'Request too large.'});
    if (path === '/api/chat' && (!Array.isArray(req.body?.messages) ||
      req.body.messages.some(m => !Array.isArray(m?.parts) || m.parts.some(p => p?.type === 'file'))))
      return res.status(400).json({error:'Only text messages are supported.'});
  }
  const ip = String(req.headers['x-vercel-forwarded-for'] || '');
  if (!isIP(ip)) return res.status(503).json({error:'Client verification unavailable.'});
  const controller = new AbortController();
  const onClose = () => { if (!res.writableEnded) controller.abort(); };
  res.on('close', onClose);
  try {
    const upstream = await fetch(new URL(path.replace(/^\//,''), config.url), {
      method:req.method,
      headers:{'X-DzD-Gateway-Key':config.secret, 'X-DzD-Tab':req.headers['x-dzd-tab'], 'X-DzD-Client-IP':ip,
        ...(body ? {'Content-Type':'application/json'} : {})},
      ...(body ? {body} : {}), redirect:'error', cache:'no-store',
      signal:AbortSignal.any([controller.signal, AbortSignal.timeout(155000)])
    });
    res.status(upstream.status);
    for (const header of ['content-type','x-vercel-ai-ui-message-stream']) {
      const value = upstream.headers.get(header);
      if (value) res.setHeader(header,value);
    }
    if (!upstream.body) return res.end();
    await pipeline(Readable.fromWeb(upstream.body),res);
  } catch {
    if (!res.headersSent && !res.destroyed) res.status(503).json({error:'Support is temporarily unavailable.'});
    else if (!res.destroyed) res.end();
  } finally { res.off('close',onClose); }
}
