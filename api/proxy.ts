import type { VercelRequest, VercelResponse } from '@vercel/node';

// Public catalog access only. Orders must go through the authenticated VPS checkout.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (req.body?.action !== 'services') return res.status(403).json({ error: 'Action not allowed' });
  const premium = req.body?.provider === 'premium';
  const url = premium ? process.env.PREMIUM_API_URL : process.env.SMM_API_URL;
  const key = premium ? process.env.PREMIUM_API_KEY : process.env.SMM_API_KEY;
  if (!url || !key) return res.status(503).json({ error: 'Provider not configured' });
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ action: 'services', key }), redirect: 'error',
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return res.status(502).json({ error: 'Provider unavailable' });
    return res.status(200).json(await response.json());
  } catch { return res.status(502).json({ error: 'Provider unavailable' }); }
}
