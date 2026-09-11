import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const { ticketId, userEmail, userName, message, sender } = req.body;

    if (!ticketId || !message) {
      return res.status(400).json({ success: false, message: 'Ticket ID and message are required' });
    }

    const supportEmail = 'support@dzd-marketing.site';

    // Create transporter for Zoho Mail
    const transporter = nodemailer.createTransport({
      host: 'smtp.zoho.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.ZOHO_EMAIL_USER,
        pass: process.env.ZOHO_EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const isSupportReply = sender === 'support';
    const recipientEmail = isSupportReply ? userEmail : supportEmail;
    const senderName = isSupportReply ? 'DZD Support Team' : (userName || 'Customer');

    const mailOptions = {
      from: `"DZD Support" <${process.env.ZOHO_EMAIL_USER || supportEmail}>`,
      to: recipientEmail,
      replyTo: isSupportReply ? supportEmail : userEmail,
      subject: `Re: [Ticket #${ticketId}] Support Update`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #1e293b; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f97316, #ea580c); color: white; padding: 25px; border-radius: 20px 20px 0 0; }
            .content { background: #ffffff; padding: 25px; border-radius: 0 0 20px 20px; border: 1px solid #e2e8f0; }
            .ticket-id { font-size: 18px; font-weight: 900; margin: 0; }
            .reply-box { background: #f8fafc; padding: 20px; border-radius: 16px; border-left: 4px solid #f97316; margin: 20px 0; }
            .footer { margin-top: 25px; font-size: 11px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <p class="ticket-id">Ticket #${ticketId} Response</p>
              <p style="font-size: 13px; opacity: 0.95; margin: 4px 0 0 0;">New reply from ${senderName}</p>
            </div>
            <div class="content">
              <p style="font-size: 14px; font-weight: 600;">Hello ${isSupportReply ? (userName || 'Customer') : 'Support Team'},</p>
              <div class="reply-box">
                ${message.replace(/\n/g, '<br/>')}
              </div>
              <p style="font-size: 12px; color: #64748b;">
                ${isSupportReply ? 'You can view this answer and reply directly on your site dashboard under Support Tickets.' : 'Please reply to this email or update the ticket status in admin dashboard.'}
              </p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} DZD Marketing Support • support@dzd-marketing.site</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);

    const newReplyId = `RPL-${Date.now()}`;
    const newReplyObj = {
      id: newReplyId,
      sender: sender || 'user',
      text: message,
      createdAt: new Date().toISOString()
    };

    // Update Firestore document with new reply via REST API
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/dzd-marketing/databases/(default)/documents/tickets/${ticketId}`;
      const getDocRes = await fetch(docUrl);
      if (getDocRes.ok) {
        const docData = await getDocRes.json();
        const fields = docData.fields || {};
        const existingReplies = fields.replies?.arrayValue?.values || [];
        
        const newReplyValue = {
          mapValue: {
            fields: {
              id: { stringValue: newReplyObj.id },
              sender: { stringValue: newReplyObj.sender },
              text: { stringValue: newReplyObj.text },
              createdAt: { stringValue: newReplyObj.createdAt }
            }
          }
        };

        const updatedReplies = [...existingReplies, newReplyValue];
        const newStatus = isSupportReply ? 'Resolved' : 'In Progress';

        fields.replies = { arrayValue: { values: updatedReplies } };
        fields.status = { stringValue: req.body.status || newStatus };

        await fetch(docUrl, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields })
        });
      }
    } catch (fsErr) {
      console.warn('Firestore REST API reply update warning:', fsErr);
    }

    return res.status(200).json({
      success: true,
      message: 'Reply sent successfully',
      reply: newReplyObj
    });
  } catch (error: any) {
    console.error('Error sending reply email:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send reply email',
      error: error.message
    });
  }
}
