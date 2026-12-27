import type { VercelRequest, VercelResponse } from '@vercel/node';

// The customer API must authenticate the bearer token and issue/revoke the PIN.
// Never accept a customer ID or generate a PIN in this proxy.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || !/^Bearer [A-Za-z0-9_.-]{16,4096}$/.test(authorization)) {
    return res.status(401).json({ error: 'Please sign in again' });
  }
  if (req.method === 'POST' && (typeof req.body?.pairingCode !== 'string' ||
      !/^(?:[2-9A-HJ-NP-Z]{10}|[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5})$/i.test(req.body.pairingCode))) {
    return res.status(400).json({ error: 'Enter the pairing code shown in your chat.' });
  }
  try {
    const base = new URL((process.env.CUSTOMER_API_BASE_URL || 'https://api.dzd-marketing.site/api').replace(/\/$/, '') + '/');
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
      return res.status(503).json({ error: 'Support PIN service unavailable' });
    }
    const upstream = await fetch(new URL('support/pin', base), {
      method: req.method,
      headers: { Authorization: authorization, Accept: 'application/json', 'Content-Type': 'application/json' },
      ...(req.method === 'POST' ? { body: JSON.stringify({ pairingCode: req.body.pairingCode }) } : {}),
      redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000)
    });
    if ([401, 403].includes(upstream.status)) return res.status(401).json({ error: 'Please sign in again' });
    if (upstream.status === 400) return res.status(400).json({ error: 'Invalid or expired chat pairing code. Start a new pairing in chat.' });
    if (upstream.status === 429) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    if (!upstream.ok) return res.status(503).json({ error: 'Support PIN service unavailable' });
    if (req.method === 'DELETE') return res.status(200).json({ success: true });
    const data = await upstream.json();
    const expires = Date.parse(data?.expiresAt);
    if (typeof data?.pin !== 'string' || !/^[2-9A-HJ-NP-Z]{12}$/.test(data.pin) ||
        !Number.isFinite(expires) || expires <= Date.now() || expires > Date.now() + 10 * 60 * 1000) {
      return res.status(502).json({ error: 'Invalid Support PIN response' });
    }
    return res.status(200).json({ pin: data.pin, expiresAt: new Date(expires).toISOString() });
  } catch {
    return res.status(503).json({ error: 'Support PIN service unavailable' });
  }
}
