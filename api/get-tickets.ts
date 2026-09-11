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

    // Fetch tickets from Firestore REST API
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/dzd-marketing/databases/(default)/documents/tickets`;
    const response = await fetch(firestoreUrl);
    
    let tickets: any[] = [];
    if (response.ok) {
      const data = await response.json();
      if (data.documents && Array.isArray(data.documents)) {
        tickets = data.documents.map((doc: any) => {
          const f = doc.fields || {};
          const parseReplies = (repVal: any) => {
            if (!repVal || !repVal.arrayValue || !repVal.arrayValue.values) return [];
            return repVal.arrayValue.values.map((v: any) => {
              const m = v.mapValue?.fields || {};
              return {
                id: m.id?.stringValue || `RPL-${Date.now()}`,
                sender: m.sender?.stringValue || 'support',
                text: m.text?.stringValue || '',
                createdAt: m.createdAt?.stringValue || new Date().toISOString()
              };
            });
          };

          return {
            id: f.id?.stringValue || doc.name.split('/').pop(),
            category: f.category?.stringValue || 'Order Problem',
            subcategory: f.subcategory?.stringValue || '',
            orderId: f.orderId?.stringValue || '',
            description: f.description?.stringValue || '',
            priority: f.priority?.stringValue || 'Medium',
            status: f.status?.stringValue || 'Open',
            createdAt: f.createdAt?.stringValue || new Date().toISOString(),
            userEmail: f.userEmail?.stringValue || 'guest@dzd.com',
            userName: f.userName?.stringValue || 'Customer',
            userId: f.userId?.stringValue || 'guest',
            attachmentName: f.attachmentName?.stringValue || null,
            replies: parseReplies(f.replies)
          };
        });

        tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Tickets retrieved successfully',
      tickets
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'API Error', error: error.message });
  }
}
