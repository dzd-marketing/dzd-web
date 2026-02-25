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

// Email to Customer - Thank You & Confirmation
const customerMailOptions = {
  from: `"DZD Marketing" <${process.env.ZOHO_EMAIL_USER}>`,
  to: user_email,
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
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          line-height: 1.6; 
          color: #333; 
          margin: 0; 
          padding: 0; 
          background-color: #f4f4f4; 
        }
        .container { 
          max-width: 600px; 
          margin: 20px auto; 
          background: white; 
          border-radius: 12px; 
          overflow: hidden; 
          box-shadow: 0 4px 10px rgba(0,0,0,0.1); 
        }
        .header { 
          background: linear-gradient(135deg, #2563eb, #1e40af); 
          color: white; 
          padding: 30px 20px; 
          text-align: center; 
        }
        .header h1 { 
          margin: 0; 
          font-size: 28px; 
          font-weight: 700; 
          letter-spacing: -0.5px; 
        }
        .header p { 
          margin: 10px 0 0; 
          opacity: 0.9; 
          font-size: 16px; 
        }
        .content { 
          padding: 30px; 
        }
        .amount-box { 
          background: #f0f9ff; 
          border: 2px dashed #2563eb; 
          border-radius: 12px; 
          padding: 20px; 
          text-align: center; 
          margin: 20px 0; 
        }
        .amount-box .label { 
          font-size: 14px; 
          color: #64748b; 
          text-transform: uppercase; 
          letter-spacing: 1px; 
        }
        .amount-box .value { 
          font-size: 42px; 
          font-weight: 800; 
          color: #2563eb; 
          line-height: 1.2; 
          margin: 5px 0; 
        }
        .amount-box .currency { 
          font-size: 18px; 
          color: #64748b; 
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
          align-items: center;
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
        /* Fixed Status Badge - Better styling */
        .status-badge { 
          background: linear-gradient(135deg, #f59e0b, #d97706); 
          color: white; 
          padding: 8px 20px; 
          border-radius: 30px; 
          font-size: 14px; 
          font-weight: 600; 
          display: inline-block;
          text-align: center;
          min-width: 160px;
          box-shadow: 0 2px 4px rgba(245, 158, 11, 0.3);
          letter-spacing: 0.3px;
        }
        .processing-box {
          background: linear-gradient(135deg, #fff7ed, #ffedd5); 
          border-left: 4px solid #f97316; 
          padding: 15px; 
          margin: 20px 0; 
          border-radius: 8px;
        }
        .processing-box p { 
          margin: 0; 
          color: #7c2d12; 
          font-size: 14px; 
        }
        .button-container {
          text-align: center;
          margin: 30px 0 20px;
        }
        /* Fixed Contact Support Button - Proper gradient and sizing */
        .btn-support { 
          display: inline-block; 
          background: linear-gradient(135deg, #2563eb, #1e40af); 
          color: white; 
          padding: 14px 36px; 
          text-decoration: none; 
          border-radius: 50px; 
          font-weight: 600; 
          font-size: 16px;
          border: none;
          cursor: pointer;
          box-shadow: 0 6px 12px rgba(37, 99, 235, 0.3);
          transition: all 0.3s ease;
          letter-spacing: 0.5px;
          min-width: 200px;
        }
        .btn-support:hover {
          background: linear-gradient(135deg, #1e40af, #1e3a8a); 
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(37, 99, 235, 0.4);
        }
        .footer { 
          background: #f1f5f9; 
          padding: 25px 20px; 
          text-align: center; 
          font-size: 14px; 
          color: #64748b; 
        }
        .footer a { 
          color: #2563eb; 
          text-decoration: none; 
          font-weight: 500;
        }
        .footer a:hover {
          text-decoration: underline;
        }
        /* Mobile Responsive */
        @media only screen and (max-width: 480px) {
          .detail-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 5px;
          }
          .status-badge {
            width: 100%;
            text-align: center;
          }
          .btn-support {
            width: 100%;
            padding: 16px 20px;
            min-width: unset;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Thank You!</h1>
          <p>Your deposit has been received</p>
        </div>
        <div class="content">
          <p>Hello <strong>${user_name}</strong>,</p>
          <p>We've received your deposit request and it's now being processed by our team. You'll receive another email once your deposit is verified.</p>
          
          <div class="amount-box">
            <div class="label">Deposit Amount</div>
            <div class="value">LKR ${formattedAmount}</div>
            <div class="currency">Sri Lankan Rupees</div>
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
            <div class="detail-row">
              <span class="detail-label">Status:</span>
              <span class="detail-value"><span class="status-badge">⏳ Pending Verification</span></span>
            </div>
          </div>

          <div class="processing-box">
            <p>
              <strong>⏱️ Processing Time:</strong> Verification typically takes 15-30 minutes during business hours. You'll be notified once completed.
            </p>
          </div>

          <p>If you have any questions, please contact our support team.</p>
          
          <!-- Fixed Button Container with proper button -->
          <div class="button-container">
            <a href="https://www.dzd-marketing.site/support" class="btn-support">📞 Contact Support</a>
          </div>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} DzD Marketing. All rights reserved.</p>
          <p style="font-size: 12px; margin-top: 10px;">This is an automated message, please do not reply directly to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Thank you for your deposit of LKR ${formattedAmount}. Your transaction ID: ${displayTransactionId}. We'll notify you once verified.`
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
