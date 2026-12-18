type WalletAction = 'balance' | 'history' | 'deposit' | 'paypal-create' | 'paypal-capture' | 'quote';

export async function walletRequest(action: WalletAction, body?: FormData | Record<string, unknown>) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Please sign in again');
  const headers: Record<string, string> = { Authorization: 'Bearer ' + token };
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/wallet?action=' + action, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Wallet service unavailable');
  return data;
}

export async function getWalletBalance() {
  const data = await walletRequest('balance');
  if (data.total_balance == null || data.pending_balance == null ||
      !Number.isFinite(Number(data.total_balance)) || !Number.isFinite(Number(data.pending_balance))) {
    throw new Error('Invalid wallet response');
  }
  return { total_balance: Number(data.total_balance).toFixed(2), pending_balance: Number(data.pending_balance).toFixed(2) };
}
