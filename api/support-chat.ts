// The old pairing API is retired. The widget uses the direct-PIN gateway.
import type { VercelRequest, VercelResponse } from '@vercel/node';
export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control','no-store');
  return res.status(410).json({error:'This support endpoint has been retired.'});
}
