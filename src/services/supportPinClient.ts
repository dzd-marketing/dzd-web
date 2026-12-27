export type SupportPin = { pin: string; expiresAt: string };

export async function supportPinRequest(method: 'POST' | 'DELETE', pairingCode?: string): Promise<SupportPin | { success: true }> {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Please sign in again');
  let response: Response;
  try {
    response = await fetch('/api/support-pin', {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      ...(method === 'POST' ? { body: JSON.stringify({ pairingCode }) } : {}),
      cache: 'no-store', redirect: 'error'
    });
  } catch {
    throw new Error('Support PIN service unavailable. Please try again.');
  }
  if (localStorage.getItem('token') !== token) throw new Error('Your session has changed. Please sign in again.');
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Support PIN service unavailable');
  if (method === 'DELETE' && data.success === true) return { success: true };
  if (method === 'POST' && typeof data.pin === 'string' && /^[2-9A-HJ-NP-Z]{12}$/.test(data.pin) &&
      typeof data.expiresAt === 'string' && Date.parse(data.expiresAt) > Date.now()) {
    return { pin: data.pin, expiresAt: data.expiresAt };
  }
  throw new Error('Invalid Support PIN response');
}
