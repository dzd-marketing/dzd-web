type WalletAction = 'balance' | 'history' | 'deposit' | 'paypal-create' | 'paypal-capture' | 'quote';

let pendingBalance: { token: string; promise: Promise<{ total_balance: string; pending_balance: string }> } | null = null;

function expireSession(token: string) {
  // Ignore responses from requests made before a newer login.
  if (localStorage.getItem('token') !== token) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('customer-session-expired'));
}

export async function walletRequest(action: WalletAction, body?: FormData | Record<string, unknown>) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Please sign in again');
  const headers: Record<string, string> = { Authorization: 'Bearer ' + token };
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const options = {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    cache: 'no-store' as const
  };
  let response: Response;
  try {
    response = await fetch('/api/wallet?action=' + action, options);
    if (!body && [502, 503, 504].includes(response.status)) {
      await new Promise(resolve => setTimeout(resolve, 500));
      response = await fetch('/api/wallet?action=' + action, options);
    }
  } catch {
    throw new Error('Wallet service unavailable. Please try again.');
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401 && data?.error === 'Please sign in again') {
    expireSession(token);
    throw new Error('Please sign in again');
  }
  if (!response.ok || !data) throw new Error(data?.error || 'Wallet service unavailable');
  return data;
}

export function getWalletBalance() {
  const token = localStorage.getItem('token');
  if (!token) return Promise.reject(new Error('Please sign in again'));
  if (pendingBalance?.token === token) return pendingBalance.promise;
  const promise = walletRequest('balance').then(data => {
    if (localStorage.getItem('token') !== token) throw new Error('Session changed');
    if (data.total_balance == null || data.pending_balance == null ||
        !Number.isFinite(Number(data.total_balance)) || !Number.isFinite(Number(data.pending_balance))) {
      throw new Error('Invalid wallet response');
    }
    return { total_balance: Number(data.total_balance).toFixed(2), pending_balance: Number(data.pending_balance).toFixed(2) };
  }).finally(() => { if (pendingBalance?.promise === promise) pendingBalance = null; });
  pendingBalance = { token, promise };
  return promise;
}
