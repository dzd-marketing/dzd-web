import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable CORS for external Admin Panel requests
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // Optional Admin secret key validation if configured in process.env.ADMIN_API_KEY
    const adminKey = req.headers['x-admin-key'] || req.query.adminKey;
    const expectedKey = process.env.ADMIN_API_KEY;

    if (expectedKey && adminKey !== expectedKey) {
      return res.status(401).json({ success: false, message: 'Unauthorized Admin Access' });
    }

    // Endpoint description for external admin panel integration
    return res.status(200).json({
      success: true,
      message: 'DZD Ticket API Endpoint connected',
      endpoints: {
        sendTicket: {
          url: 'POST /api/send-ticket',
          description: 'Used by website users to submit tickets & notify support@dzd-marketing.site',
          body: { subject: 'string', category: 'string', description: 'string', userEmail: 'string', userName: 'string' }
        },
        replyTicket: {
          url: 'POST /api/reply-ticket',
          description: 'Used by Admin Panel to answer user tickets & send Nodemailer email to customer',
          body: { ticketId: 'string', userEmail: 'string', userName: 'string', message: 'string', sender: 'support' }
        }
      }
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'API Error', error: error.message });
  }
}
