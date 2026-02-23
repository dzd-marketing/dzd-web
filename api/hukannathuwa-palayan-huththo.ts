import { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'https://www.dzd-marketing.site');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Firebase-Init, X-Public-Access');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Check request types
    const isFirebaseInit = req.headers['x-firebase-init'] === 'true';
    const isPublicAccess = req.headers['x-public-access'] === 'true';
    
    // Allow public access for login/signup pages and Firebase init
    if (!isFirebaseInit && !isPublicAccess) {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized - Missing or invalid token' });
      }
      
      // You can optionally verify the token here if needed
      // const token = authHeader.split(' ')[1];
      // Verify token with Firebase Admin SDK if you want extra security
    }

    // Return all environment variables
    return res.status(200).json({
      // Billing & Payments
      BILLING_API_URL: process.env.BILLING_API_URL,
      PAYPAL_WORKER_URL: process.env.PAYPAL_WORKER_URL,
      PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID || 'sb',
      LKR_TO_USD_RATE: process.env.LKR_TO_USD_RATE || '310',
      
      // EmailJS
      EMAILJS_PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY,
      EMAILJS_SERVICE_ID: process.env.EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID,
      
      // Admin
      ADMIN_EMAIL: process.env.ADMIN_EMAIL,
      APP_PASSWORD: process.env.APP_PASSWORD,
      
      // Security
      CLOUDFLARE_TURNSTILE_SITE_KEY: process.env.CLOUDFLARE_TURNSTILE_SITE_KEY,
      
      // Firebase Config (these are safe to be public)
      FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
      FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
      FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
      FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
      FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
      FIREBASE_MEASUREMENT_ID: process.env.FIREBASE_MEASUREMENT_ID,
      
      // Exchange Rate API
      EXCHANGE_API: process.env.EXCHANGE_API,
    });
    
  } catch (error) {
    console.error('Config API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
