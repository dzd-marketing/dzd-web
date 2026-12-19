import type { VercelRequest, VercelResponse } from '@vercel/node';

const API = (process.env.CUSTOMER_API_BASE_URL || 'https://api.dzd-marketing.site/api').replace(/\/$/, '');
const WORKER = (process.env.BILLING_WORKER_URL || 'https://dzd-billing-api.sitewasd2026.workers.dev').replace(/\/$/, '');
const MAX_FILE = 4 * 1024 * 1024;

async function authenticatedUser(req: VercelRequest) {
  const header = req.headers.authorization;
  if (!header || !/^Bearer [A-Za-z0-9_.-]+$/.test(header)) return null;
  const response = await fetch(API + '/account/profile', {
    headers: { Authorization: header }, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(15000)
  });
  if ([401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error('Customer API unavailable');
  const profile = await response.json();
  return typeof profile.uid === 'string' && profile.uid ? profile : null;
}

async function readRequest(req: VercelRequest) {
  const length = Number(req.headers['content-length'] || 0);
  if (length > MAX_FILE + 65536) throw new Error('Request too large');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.from(chunk);
    size += buf.length;
    if (size > MAX_FILE + 65536) throw new Error('Request too large');
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export const config = { api: { bodyParser: false } };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const action = typeof req.query.action === 'string' ? req.query.action : '';
  const methods: Record<string, string> = {
    balance: 'GET', history: 'GET', deposit: 'POST',
    'paypal-create': 'POST', 'paypal-capture': 'POST', quote: 'POST'
  };
  if (!Object.hasOwn(methods, action) || req.method !== methods[action]) {
    return res.status(405).json({ error: 'Unsupported wallet action' });
  }
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Please sign in again' });
    const token = process.env.BILLING_API_TOKEN;
    if (!token) return res.status(503).json({ error: 'Billing is not configured' });
    let path = '';
    let body: BodyInit | undefined;
    const headers: Record<string, string> = { Authorization: 'Bearer ' + token };
    if (action === 'balance' || action === 'history') {
      path = (action === 'balance' ? '/get-balance' : '/get-history') +
        '?userId=' + encodeURIComponent(user.uid);
    } else if (action === 'deposit') {
      if (!req.headers['content-type']?.startsWith('multipart/form-data')) {
        return res.status(400).json({ error: 'Receipt required' });
      }
      const bytes = await readRequest(req);
      const form = await new Response(bytes, { headers: { 'Content-Type': req.headers['content-type'] } }).formData();
      const receipt = form.get('receipt');
      const amount = Number(form.get('amount'));
      if (!(receipt instanceof Blob) || receipt.size > MAX_FILE || receipt.size === 0 ||
          !['image/jpeg', 'image/png', 'application/pdf'].includes(receipt.type) ||
          !Number.isFinite(amount) || amount <= 0 || amount > 1000000000 ||
          Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001) {
        return res.status(400).json({ error: 'Invalid receipt or amount' });
      }
      const safeForm = new FormData();
      safeForm.set('userId', user.uid);
      safeForm.set('email', user.email || 'no-email');
      safeForm.set('username', user.fullName || user.username || 'Customer');
      safeForm.set('amount', String(amount));
      safeForm.set('receipt', receipt, 'receipt.' + (receipt.type === 'application/pdf' ? 'pdf' : receipt.type === 'image/png' ? 'png' : 'jpg'));
      path = '/submit-deposit';
      body = safeForm;
    } else {
      const bytes = await readRequest(req);
      let data;
      try { data = JSON.parse(bytes.toString('utf8')); }
      catch { return res.status(400).json({ error: 'Invalid JSON' }); }
      if (action === 'quote') {
        const rate = Number(process.env.LKR_PER_USD);
        const lkr = Number(data.lkrAmount);
        if (!Number.isFinite(rate) || rate <= 0) return res.status(503).json({ error: 'PayPal rate is not configured' });
        if (!Number.isFinite(lkr) || lkr <= 0 || lkr > 1000000) return res.status(400).json({ error: 'Invalid amount' });
        const usdAmount = Math.round(lkr / rate * 100) / 100;
        if (usdAmount < 0.01) return res.status(400).json({ error: 'Amount too small' });
        return res.status(200).json({ usdAmount, lkrAmount: Math.round(usdAmount * rate * 100) / 100, rate });
      }
      headers['Content-Type'] = 'application/json';
      if (action === 'paypal-create') {
        const amount = Number(data.amount);
        if (!Number.isFinite(amount) || amount < 0.01 || amount > 100000 ||
            Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001) {
          return res.status(400).json({ error: 'Invalid USD amount' });
        }
        path = '/create-paypal-order';
        body = JSON.stringify({ userId: user.uid, amount });
      } else {
        if (typeof data.orderId !== 'string' || !/^[A-Za-z0-9_-]{5,100}$/.test(data.orderId)) {
          return res.status(400).json({ error: 'Invalid PayPal order' });
        }
        path = '/capture-paypal-order';
        body = JSON.stringify({ userId: user.uid, orderId: data.orderId });
      }
    }
    const response = await fetch(WORKER + path, {
      method: req.method, headers, body, redirect: 'error', signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) return res.status([401, 403].includes(response.status) || response.status >= 500 ? 502 : response.status)
      .json({ error: 'Billing request failed' });
    return res.status(200).json(await response.json());
  } catch (error) {
    return res.status(error instanceof Error && error.message === 'Request too large' ? 413 : 502)
      .json({ error: 'Wallet service unavailable' });
  }
}
