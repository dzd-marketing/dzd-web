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
        user: process.env.ZOHO_EMAIL_USER,
        pass: process.env.ZOHO_EMAIL_PASS,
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

      // Send email
      await transporter.sendMail({
        from: `"DzD Marketing" <${process.env.ZOHO_EMAIL_USER}>`,
        to: email,
        subject: 'Password Reset Code - DzD Marketing',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #1e293b; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #2563eb, #7c3aed); color: white; padding: 30px; border-radius: 30px 30px 0 0; }
              .content { background: #f8fafc; padding: 30px; border-radius: 0 0 30px 30px; border: 1px solid #e2e8f0; }
              .code-box { background: #2563eb; padding: 20px; text-align: center; border-radius: 20px; margin: 25px 0; }
              .reset-code { color: white; font-size: 48px; font-weight: 900; letter-spacing: 8px; }
              .footer { margin-top: 30px; font-size: 10px; color: #94a3b8; text-align: center; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="margin: 0; font-size: 24px;">DzD Marketing</h1>
                <p style="opacity: 0.9; margin: 5px 0 0;">Password Reset Request</p>
              </div>
              <div class="content">
                <p style="color: #4b5563;">You requested to reset your password. Use the following 6-digit code:</p>
                
                <div class="code-box">
                  <span class="reset-code">${resetCode}</span>
                </div>
                
                <p style="color: #4b5563;">This code will expire in <strong>15 minutes</strong>.</p>
                <p style="color: #94a3b8; font-size: 14px;">If you didn't request this, please ignore this email.</p>
                
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 25px 0;">
                
                <p style="color: #94a3b8; font-size: 12px; text-align: center;">
                  © 2026 DzD Marketing. All rights reserved.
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
