// api/send-customer-thankyou.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

interface EmailRequestBody {
  user_email: string;
  user_name: string;
  amount: string | number;
  deposit_id?: string | number;
  transaction_id?: string;
  deposit_date?: string;
}

export default async function handler(
  req: VercelRequest, 
  res: VercelResponse
): Promise<void> {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only accept POST
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { 
      user_email, 
      user_name, 
      amount, 
      deposit_id,
      transaction_id,
      deposit_date 
    } = req.body as EmailRequestBody;

    // Validate required fields
    if (!user_email || !user_name || !amount) {
      res.status(400).json({ 
        error: 'Missing required fields: user_email, user_name, amount' 
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(user_email)) {
      res.status(400).json({ 
        error: 'Invalid email format' 
      });
      return;
    }

    // Check environment variables
    if (!process.env.ZOHO_EMAIL_USER || !process.env.ZOHO_EMAIL_PASS) {
      console.error('Missing Zoho email credentials in environment variables');
      res.status(500).json({ 
        error: 'Email service configuration error' 
      });
      return;
    }

    // Create transporter with Zoho SMTP
    const transporter = nodemailer.createTransport({
      host: 'smtp.zoho.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.ZOHO_EMAIL_USER,
        pass: process.env.ZOHO_EMAIL_PASS,
      },
    });

    // Verify transporter connection
    await transporter.verify();

    // Parse and format amount
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numericAmount) || numericAmount <= 0) {
      res.status(400).json({ 
        error: 'Invalid amount value' 
      });
      return;
    }

    const formattedAmount = numericAmount.toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    // Format date
    const formattedDate = deposit_date 
      ? new Date(deposit_date).toLocaleString('en-LK', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      : new Date().toLocaleString('en-LK', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });

    // Generate transaction display ID
    const displayTransactionId = transaction_id || deposit_id?.toString() || `DEP-${Date.now()}`;

const customerMailOptions = {
  from: `"DZD Marketing" <${process.env.ZOHO_EMAIL_USER}>`,
  to: user_email,
  replyTo: `support@dzd-marketing.site`, // Add reply-to address
  subject: 'Your Deposit Received - Thank You!',
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Deposit Confirmation</title>
      <style>
        body { 
          font-family: Arial, Helvetica, sans-serif; 
          line-height: 1.6; 
          color: #333333; 
          margin: 0; 
          padding: 0; 
          background-color: #f4f4f4; 
        }
        .container { 
          max-width: 600px; 
          margin: 20px auto; 
          background: #ffffff; 
          border-radius: 12px; 
          overflow: hidden; 
          box-shadow: 0 4px 10px rgba(0,0,0,0.1); 
        }
        .header { 
          background: #2563eb; 
          color: #ffffff; 
          padding: 30px 20px; 
          text-align: center; 
        }
        .header h1 { 
          margin: 0; 
          font-size: 28px; 
          font-weight: 600; 
        }
        .content { 
          padding: 30px; 
          background: #ffffff;
        }
        .amount-box { 
          background: #f0f9ff; 
          border: 2px solid #2563eb; 
          border-radius: 12px; 
          padding: 20px; 
          text-align: center; 
          margin: 20px 0; 
        }
        .amount-box .value { 
          font-size: 42px; 
          font-weight: 700; 
          color: #2563eb; 
          margin: 5px 0; 
        }
        .details { 
          background: #f8fafc; 
          border-radius: 8px; 
          padding: 20px; 
          margin: 20px 0; 
        }
        .detail-row { 
          display: flex; 
          justify-content: space-between; 
          padding: 10px 0; 
          border-bottom: 1px solid #e2e8f0; 
        }
        .detail-row:last-child { 
          border-bottom: none; 
        }
        .detail-label { 
          font-weight: 600; 
          color: #475569; 
        }
        .detail-value { 
          color: #0f172a; 
          font-weight: 500; 
        }
        .processing-box {
          background: #f8fafc; 
          border-left: 4px solid #2563eb; 
          padding: 15px; 
          margin: 20px 0; 
          border-radius: 4px;
        }
        .footer { 
          background: #f8fafc; 
          padding: 25px 20px; 
          text-align: center; 
          font-size: 13px; 
          color: #64748b; 
        }
        .footer a { 
          color: #2563eb; 
          text-decoration: underline; 
        }
        @media only screen and (max-width: 480px) {
          .detail-row {
            flex-direction: column;
            gap: 5px;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Thank You!</h1>
          <p>Your deposit has been received</p>
        </div>
        <div class="content">
          <p>Hello ${user_name},</p>
          <p>We've received your deposit request and it's now being processed.</p>
          
          <div class="amount-box">
            <div style="font-size: 14px; color: #64748b; margin-bottom: 5px;">Deposit Amount</div>
            <div class="value">LKR ${formattedAmount}</div>
          </div>

          <div class="details">
            <div class="detail-row">
              <span class="detail-label">Transaction ID:</span>
              <span class="detail-value">${displayTransactionId}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Date & Time:</span>
              <span class="detail-value">${formattedDate}</span>
            </div>
          </div>

          <div class="processing-box">
            <p style="margin: 0; color: #0f172a;">
              <strong>Processing Time:</strong> 15-30 minutes during business hours.
            </p>
          </div>

          <p style="margin-top: 25px;">Contact us: <a href="mailto:support@dzd-marketing.site">support@dzd-marketing.site</a></p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} DZD Marketing. All rights reserved.</p>
          <p style="font-size: 12px; margin-top: 15px;">This is a transactional email regarding your deposit.</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Thank you for your deposit of LKR ${formattedAmount}.\n\nTransaction ID: ${displayTransactionId}\nDate: ${formattedDate}\n\nYour deposit is being processed and will be verified within 15-30 minutes during business hours.\n\nContact us: support@dzd-marketing.site\n\n© ${new Date().getFullYear()} DZD Marketing.`,
  headers: {
    'List-Unsubscribe': `<mailto:unsubscribe@dzd-marketing.site?subject=unsubscribe>`,
    'Precedence': 'bulk',
    'X-Auto-Response-Suppress': 'OOF, AutoReply'
  }
};
    // Send email
    const info = await transporter.sendMail(customerMailOptions);
    
    console.log('✅ Customer thank you email sent:', {
      messageId: info.messageId,
      to: user_email,
      amount: formattedAmount
    });

    res.status(200).json({ 
      success: true, 
      message: 'Thank you email sent successfully',
      messageId: info.messageId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Email sending error:', error);
    
    // Determine if it's a nodemailer error or general error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    res.status(500).json({ 
      error: 'Failed to send email',
      details: errorMessage,
      ...(process.env.NODE_ENV === 'development' && { stack: errorStack })
    });
  }
}
