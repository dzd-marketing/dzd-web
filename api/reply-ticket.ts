// Retired Firestore ticket endpoint. Use the authenticated VPS ticket API.
import type { VercelRequest, VercelResponse } from '@vercel/node';
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control','no-store');
  return res.status(410).json({error:'This ticket endpoint has been retired.'});
}
