import type { VercelRequest, VercelResponse } from '@vercel/node';
import { forwardSupport } from '../../server/supportGatewayProxy.mjs';
export default function handler(req: VercelRequest, res: VercelResponse) {
  const action = req.query.action;
  if (action === 'retired') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(410).json({error:'This endpoint has been retired.'});
  }
  if (typeof action !== 'string' || !['status','contact','verify','disconnect','ticket'].includes(action))
    return res.status(404).json({error:'Not found.'});
  return forwardSupport(req, res, '/api/support/' + action);
}
