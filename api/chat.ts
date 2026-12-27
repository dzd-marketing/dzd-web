import type { VercelRequest, VercelResponse } from '@vercel/node';
import { forwardSupport } from '../server/supportGatewayProxy.mjs';
export const config = { maxDuration: 180 };
export default function handler(req: VercelRequest, res: VercelResponse) {
  return forwardSupport(req, res, '/api/chat');
}
