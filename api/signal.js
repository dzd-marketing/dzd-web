// The former signal handler was commented out and contained embedded credentials.
// Paid WhatsApp checkout must be implemented and authorized server-side first.
export default function handler(req, res) {
  return res.status(503).json({ error: 'WhatsApp Boost checkout is unavailable' });
}
