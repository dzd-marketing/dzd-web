// Currency conversion utility using your WhatsApp bot's API
const EXCHANGE_API_URL = 'https://open.er-api.com/v6/latest/USD';

export interface ExchangeRate {
  rates: Record<string, number>;
  base: string;
  date: string;
  time_last_updated: number;
}

// Cache exchange rate for 1 hour
let rateCache: { rate: number; timestamp: number } | null = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export async function getLkrToUsdRate(): Promise<number> {
  try {
    // Check cache first
    if (rateCache && Date.now() - rateCache.timestamp < CACHE_DURATION) {
      return rateCache.rate;
    }

    const response = await fetch(EXCHANGE_API_URL);
    const data: ExchangeRate = await response.json();
    
    // Get LKR rate from USD base (1 USD = ? LKR)
    const usdToLkr = data.rates.LKR;
    // Convert to LKR to USD (1 LKR = ? USD)
    const lkrToUsd = 1 / usdToLkr;
    
    // Update cache
    rateCache = {
      rate: lkrToUsd,
      timestamp: Date.now()
    };
    
    return lkrToUsd;
  } catch (error) {
    console.error('Failed to fetch exchange rate:', error);
    // Fallback to default rate if API fails
    return 0.003225; // 1/310 = 0.003225
  }
}

// Async version (returns Promise)
export async function convertLkrToUsdAsync(lkrAmount: number): Promise<number> {
  const rate = await getLkrToUsdRate();
  return lkrAmount * rate;
}

// Sync version (uses cached rate or fallback)
export function convertLkrToUsd(lkrAmount: number, customRate?: number): number {
  if (customRate) {
    return lkrAmount * customRate;
  }
  
  // Use cached rate if available, otherwise use fallback
  const rate = rateCache?.rate || 0.003225;
  return lkrAmount * rate;
}

export async function convertUsdToLkrAsync(usdAmount: number): Promise<number> {
  const rate = await getLkrToUsdRate();
  return usdAmount / rate; // Since rate is LKR to USD
}

export function convertUsdToLkr(usdAmount: number, customRate?: number): number {
  if (customRate) {
    return usdAmount / customRate;
  }
  
  const rate = rateCache?.rate || 0.003225;
  return usdAmount / rate;
}

export function formatCurrency(amount: number, currency: 'LKR' | 'USD'): string {
  if (currency === 'LKR') {
    return `LKR ${amount.toFixed(2)}`;
  } else {
    return `$${amount.toFixed(2)}`;
  }
}

// Helper to get the current rate synchronously
export function getCurrentRate(): number {
  return rateCache?.rate || 0.003225;
}
