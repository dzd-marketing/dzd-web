import type { VercelRequest, VercelResponse } from '@vercel/node';
import axios from 'axios';
import * as cheerio from 'cheerio';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ success: false, message: 'URL එකක් ලබා දෙන්න.' });
  }

  try {
    const response = await axios.get(url, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    const description = $('meta[name="description"]').attr('content') || 
                        $('.channel-description-text').text() || 
                        '';

    const isAllowed = /react/i.test(description);

    if (isAllowed) {
      return res.status(200).json({ success: true, message: 'Validation සාර්ථකයි!' });
    } else {
      return res.status(403).json({ success: false, message: 'Description එකේ "react" වචනය නැත.' });
    }

  } catch (error: any) {
    console.error("Validation Error:", error.message);
    return res.status(500).json({ success: false, message: 'දෝෂයක් සිදුවිය', error: error.message });
  }
}
