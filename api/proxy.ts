import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // ── Determine which provider this request is for ──────────────────────────
  // Frontend sends: { provider: 'premium', action: 'add', ... }
  // If provider is missing or 'default', routes to the default SMM panel.
  const provider = req.body?.provider || 'default';

  // Remove 'provider' from the params we forward upstream — it's internal only
  const { provider: _removed, ...forwardParams } = req.body || {};

  if (provider === 'premium') {
    // ── PREMIUM PROVIDER ────────────────────────────────────────────────────
    const PREMIUM_API_URL = process.env.PREMIUM_API_URL;
    const PREMIUM_API_KEY = process.env.PREMIUM_API_KEY;

    if (!PREMIUM_API_URL || !PREMIUM_API_KEY) {
      return res.status(500).json({ error: 'Premium API configuration missing on server' });
    }

    // Allowlist — only safe order actions exposed through this proxy
    const allowedActions = ['add', 'status', 'services'];
    if (!allowedActions.includes(forwardParams.action)) {
      return res.status(403).json({ error: 'Action not allowed for premium provider' });
    }

    try {
      const response = await fetch(PREMIUM_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          key: PREMIUM_API_KEY, // injected server-side — never in the browser
          ...forwardParams
        }).toString()
      });

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        return res.status(response.status).json(data);
      } else {
        const text = await response.text();
        return res.status(response.status).send(text);
      }
    } catch (error: any) {
      console.error('Premium Proxy Error:', error);
      return res.status(500).json({ error: 'Internal Proxy Error', details: error.message });
    }

  } else {
    // ── DEFAULT PROVIDER (existing logic — unchanged) ───────────────────────
    const SMM_API_URL = process.env.SMM_API_URL;
    const SMM_API_KEY = process.env.SMM_API_KEY;

    if (!SMM_API_URL || !SMM_API_KEY) {
      return res.status(500).json({ error: 'API configuration missing on server' });
    }

    try {
      const response = await fetch(SMM_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          key: SMM_API_KEY,
          action: forwardParams.action,
          ...forwardParams
        }).toString()
      });

      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const data = await response.json();
        return res.status(response.status).json(data);
      } else {
        const text = await response.text();
        return res.status(response.status).send(text);
      }
    } catch (error: any) {
      console.error('Proxy Error:', error);
      return res.status(500).json({ error: 'Internal Proxy Error', details: error.message });
    }
  }
}
