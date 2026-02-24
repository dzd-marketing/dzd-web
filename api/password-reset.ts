import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';
import admin from 'firebase-admin';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = admin.firestore();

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
    const { action, email, code, userId, newPassword } = req.body;

    // Create transporter for Zoho Mail
    const transporter = nodemailer.createTransport({
      host: 'smtp.zoho.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.ZOHO_EMAIL_RESET_USER,
        pass: process.env.ZOHO_EMAIL_RESET_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // ACTION: Send reset code (combined: check email + store + send)
    if (action === 'send-reset-code') {
      // Check if user exists in Firestore
      const usersRef = db.collection('users');
      const snapshot = await usersRef.where('email', '==', email).get();
      
      if (snapshot.empty) {
        return res.status(404).json({ 
          success: false, 
          message: 'No account found with this email address' 
        });
      }

      const userDoc = snapshot.docs[0];
      const userId = userDoc.id;
      
      // Generate 6-digit code
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store in Firestore with 15 min expiry
      await db.collection('resetCodes').doc(userId).set({
        code: resetCode,
        email: email,
        expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 15 * 60 * 1000)),
        used: false,
        createdAt: admin.firestore.Timestamp.now()
      });

// Updated email HTML section in your API

await transporter.sendMail({
  from: `"DzD Marketing" <${process.env.ZOHO_EMAIL_RESET_USER}>`,
  to: email,
  subject: 'Your password reset code for DzD Marketing',
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.5;
          color: #24292e;
          background-color: #ffffff;
        }
        
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 32px 24px;
        }
        
        .header {
          margin-bottom: 32px;
        }
        
        .logo {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 24px;
        }
        
        .logo-icon {
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .logo-icon span {
          color: white;
          font-weight: bold;
          font-size: 18px;
        }
        
        .logo-text {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
        }
        
        .logo-text span {
          color: #2563eb;
        }
        
        .title {
          font-size: 20px;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 8px;
        }
        
        .subtitle {
          font-size: 14px;
          color: #6b7280;
          margin-bottom: 32px;
        }
        
        .code-container {
          background-color: #f6f8fa;
          border: 1px solid #e1e4e8;
          border-radius: 12px;
          padding: 32px;
          margin-bottom: 32px;
          text-align: center;
        }
        
        .code-label {
          font-size: 12px;
          font-weight: 600;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 16px;
        }
        
        .reset-code {
          font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', monospace;
          font-size: 42px;
          font-weight: 600;
          letter-spacing: 8px;
          color: #1f2937;
          margin-bottom: 16px;
        }
        
        .code-footer {
          font-size: 13px;
          color: #6b7280;
        }
        
        .warning-box {
          background-color: #fff8c5;
          border: 1px solid #f9d71c;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 32px;
        }
        
        .warning-title {
          font-size: 14px;
          font-weight: 600;
          color: #735f0d;
          margin-bottom: 8px;
        }
        
        .warning-text {
          font-size: 13px;
          color: #735f0d;
          margin-bottom: 8px;
        }
        
        .warning-text:last-child {
          margin-bottom: 0;
        }
        
        .divider {
          height: 1px;
          background-color: #e1e4e8;
          margin: 32px 0;
        }
        
        .footer {
          text-align: center;
        }
        
        .footer-text {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 8px;
        }
        
        .footer-links {
          font-size: 12px;
        }
        
        .footer-links a {
          color: #2563eb;
          text-decoration: none;
          margin: 0 8px;
        }
        
        .footer-links a:hover {
          text-decoration: underline;
        }
        
        @media only screen and (max-width: 480px) {
          .container {
            padding: 24px 16px;
          }
          
          .code-container {
            padding: 24px 16px;
          }
          
          .reset-code {
            font-size: 32px;
            letter-spacing: 4px;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header with Logo -->
<div class="header" style="text-align: center; margin-bottom: 32px;">
  <div style="margin-bottom: 24px;">
    <div style="display: inline-block; background: linear-gradient(135deg, #2563eb, #3b82f6); border-radius: 12px; padding: 12px 24px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);">
      <span style="color: white; font-size: 28px; font-weight: 800; letter-spacing: 2px;">DZD-MARKETING</span>
    </div>
  </div>
  
  <h1 style="font-size: 24px; font-weight: 600; color: #1f2937; margin-bottom: 8px;">Please verify your identity</h1>
  <p style="font-size: 16px; color: #6b7280; margin-bottom: 32px;">Here is your password reset authentication code:</p>
</div>
        
        <!-- Reset Code Box -->
        <div class="code-container">
          <div class="code-label">Authentication code</div>
          <div class="reset-code">${resetCode}</div>
          <div class="code-footer">
            This code is valid for <strong>15 minutes</strong> and can only be used once.
          </div>
        </div>
        
        <!-- Security Warning -->
        <div class="warning-box">
          <div class="warning-title">⚠️ Important security notice</div>
          <div class="warning-text">
            Please don't share this code with anyone. We will never ask for it via phone, email, or any other communication channel.
          </div>
        </div>
        
        <!-- Request Info -->
        <div style="margin-bottom: 32px;">
          <p style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">
            Requested from: <span style="color: #1f2937; font-weight: 500;">${email}</span>
          </p>
          <p style="font-size: 13px; color: #6b7280;">
            Time: <span style="color: #1f2937; font-weight: 500;">${new Date().toLocaleString('en-US', { 
              hour: 'numeric', 
              minute: 'numeric',
              hour12: true,
              month: 'long',
              day: 'numeric',
              year: 'numeric'
            })}</span>
          </p>
        </div>
        
        <div class="divider"></div>
        
        <!-- Footer -->
        <div class="footer">
          <p class="footer-text">
            You're receiving this email because a password reset code was requested for your DzD Marketing account.
          </p>
          <p class="footer-text" style="margin-bottom: 16px;">
            If this wasn't you, please ignore this email or <a href="https://www.dzd-marketing.site/Contact" style="color: #2563eb; text-decoration: none;">contact support</a> immediately.
          </p>
          
          <div class="footer-links">
            <a href="https://www.dzd-marketing.site/about-us">About-Us</a>
            <span style="color: #e1e4e8;">•</span>
            <a href="https://www.dzd-marketing.site/support">Support</a>
            <span style="color: #e1e4e8;">•</span>
            <a href="https://www.dzd-marketing.site/Contact">Contact</a>
          </div>
          
          <p class="footer-text" style="margin-top: 24px;">
            © ${new Date().getFullYear()} DzD Marketing. All rights reserved.
          </p>
          
          <p class="footer-text" style="font-size: 11px;">
            Colombo, Sri Lanka
          </p>
        </div>
      </div>
    </body>
    </html>
  `
});

      return res.status(200).json({ 
        success: true, 
        message: 'Reset code sent successfully',
        userId: userId
      });
    }

    // ACTION: Verify reset code
    if (action === 'verify-code') {
      const resetDoc = await db.collection('resetCodes').doc(userId).get();
      
      if (!resetDoc.exists) {
        return res.status(400).json({ 
          valid: false,
          message: 'Invalid reset request' 
        });
      }

      const data = resetDoc.data();
      const now = admin.firestore.Timestamp.now();
      
      if (data?.code !== code) {
        return res.status(400).json({ 
          valid: false,
          message: 'Invalid code' 
        });
      }

      if (data?.used) {
        return res.status(400).json({ 
          valid: false,
          message: 'Code already used' 
        });
      }

      if (now > data?.expiresAt) {
        return res.status(400).json({ 
          valid: false,
          message: 'Code expired' 
        });
      }

      return res.status(200).json({ 
        valid: true,
        message: 'Code verified successfully' 
      });
    }

    // ACTION: Update password
    if (action === 'update-password') {
      // Verify code one more time
      const resetDoc = await db.collection('resetCodes').doc(userId).get();
      
      if (!resetDoc.exists) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid reset request' 
        });
      }

      const data = resetDoc.data();
      
      if (data?.code !== code) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid code' 
        });
      }

      if (data?.used) {
        return res.status(400).json({ 
          success: false, 
          error: 'Code already used' 
        });
      }

      // Update password in Firebase Auth
      const userRecord = await admin.auth().getUserByEmail(email);
      await admin.auth().updateUser(userRecord.uid, {
        password: newPassword
      });

      // Mark code as used and delete it
      await db.collection('resetCodes').doc(userId).delete();

      return res.status(200).json({ 
        success: true, 
        message: 'Password updated successfully' 
      });
    }

    return res.status(400).json({ 
      success: false, 
      message: 'Invalid action' 
    });

  } catch (error: any) {
    console.error('Error in password reset API:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to process request'
    });
  }
}
