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
    const isSupportReply = sender === 'support';
    const recipientEmail = isSupportReply ? (userEmail || supportEmail) : supportEmail;
    const senderName = isSupportReply ? 'DZD Support Team' : (userName || 'Customer');

    const mailOptions = {
      from: `"DZD Support Team" <${process.env.ZOHO_EMAIL_USER || 'yourownwpbot@gmail.com'}>`,
      to: recipientEmail,
      replyTo: supportEmail,
      subject: `[Ticket #${ticketId}] Support Answered — DZD Support Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f8fafc; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
            .header { background: linear-gradient(135deg, #f97316, #ea580c); color: white; padding: 30px 25px; text-align: center; }
            .ticket-id { font-size: 24px; font-weight: 900; margin: 0; letter-spacing: -0.02em; }
            .subtitle { font-size: 13px; opacity: 0.95; margin: 6px 0 0 0; font-weight: 600; }
            .content { padding: 30px 25px; }
            .greeting { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
            .reply-box { background: #fff7ed; padding: 20px; border-radius: 16px; border-left: 4px solid #f97316; margin: 20px 0; color: #1e293b; font-size: 14px; line-height: 1.7; }
            .info-text { font-size: 12px; color: #64748b; margin-top: 20px; line-height: 1.5; }
            .footer { background: #f8fafc; padding: 20px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <p class="ticket-id">Ticket #${ticketId}</p>
              <p class="subtitle">Your support ticket has been answered by ${senderName}</p>
            </div>
            <div class="content">
              <p class="greeting">Hello ${userName || 'Customer'},</p>
              <p style="font-size: 13px; color: #475569;">Our support team has provided an update regarding your inquiry:</p>
              <div class="reply-box">
                ${message.replace(/\n/g, '<br/>')}
              </div>
              <p class="info-text">
                You can also view this conversation history directly in your user dashboard under <strong>Support Tickets</strong>.
              </p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} DZD Marketing Support • ${supportEmail}</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    // Try primary transporter (Zoho) first, fallback to Gmail transporter
    let emailSent = false;
    if (process.env.ZOHO_EMAIL_USER && process.env.ZOHO_EMAIL_PASS) {
      try {
        const zohoTransporter = nodemailer.createTransport({
          host: 'smtp.zoho.com',
          port: 465,
          secure: true,
          auth: {
            user: process.env.ZOHO_EMAIL_USER,
            pass: process.env.ZOHO_EMAIL_PASS,
          },
          tls: { rejectUnauthorized: false }
        });
        await zohoTransporter.sendMail(mailOptions);
        emailSent = true;
      } catch (zErr) {
        console.warn('Zoho Mail send attempt failed, trying fallback:', zErr);
      }
    }

    if (!emailSent) {
      try {
        const gmailTransporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: 'yourownwpbot@gmail.com',
            pass: 'dxll gzvc defa evvk'
          }
        });
        await gmailTransporter.sendMail({
          ...mailOptions,
          from: `"DZD Support Team" <yourownwpbot@gmail.com>`
        });
        emailSent = true;
      } catch (gErr) {
        console.error('Gmail fallback email send error:', gErr);
      }
    }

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
