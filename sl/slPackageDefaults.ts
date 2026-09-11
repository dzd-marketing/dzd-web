/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  DZD MARKETING · SRI LANKAN AUDIENCE SERVICES
 *  Default / fallback package data.
 *
 *  The live data comes from the backend:  GET /api/sl-packages
 *  (editable from the admin panel → "SL Packages").
 *  If the API is unreachable we render this bundled list so the page
 *  never shows up empty for a customer.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const SL_WHATSAPP_NUMBER = '94753948303'; // +94 75 394 8303

export interface SlPackage {
  id?: number;
  title: string;
  price: number;
  old_price?: number | null;
  badge?: string | null;
  features?: string[] | string | null;
  note?: string | null;
  sort_order?: number;
  is_active?: number;
}

export interface SlCategory {
  id?: number;
  slug: string;
  title: string;
  emoji?: string | null;
  platform: string;
  accent?: string | null;
  tagline?: string | null;
  note?: string | null;
  sort_order?: number;
  is_active?: number;
  packages: SlPackage[];
}

export interface SlSettings {
  page_title: string;
  page_subtitle: string;
  whatsapp_number: string;
  whatsapp_label: string;
  currency_symbol: string;
  notice: string;
  page_active: number;
}

export const DEFAULT_SL_SETTINGS: SlSettings = {
  page_title: 'Sri Lanka Audience Services',
  page_subtitle:
    '100% real Sri Lankan audience for Facebook & TikTok. Pick a package — payment and delivery are handled on WhatsApp.',
  whatsapp_number: SL_WHATSAPP_NUMBER,
  whatsapp_label: '+94 75 394 8303',
  currency_symbol: 'Rs.',
  notice:
    'ඔයාගේ package එක තෝරලා BUY ඔබන්න — WhatsApp එකෙන් order එක confirm කරන්න. Payments & delivery 100% manual, safe.',
  page_active: 1,
};

export const DEFAULT_SL_CATEGORIES: SlCategory[] = [
  {
    slug: 'fb-sl-followers',
    title: 'Facebook Sri Lanka Followers',
    emoji: '🇱🇰',
    platform: 'facebook',
    accent: 'blue',
    tagline: '100% Sri Lankan profiles · Real audience',
    note: 'Page link එක WhatsApp එකේ යවන්න — followers gradual විදිහට එකතු වෙනවා.',
    sort_order: 1,
    is_active: 1,
    packages: [
      {
        title: '500 Followers',
        price: 990,
        badge: 'STARTER',
        features: ['100% Sri Lankan audience', 'Gradual safe delivery', 'No password needed'],
        sort_order: 1,
        is_active: 1,
      },
      {
        title: '1K Followers',
        price: 1490,
        badge: 'POPULAR',
        features: ['100% Sri Lankan audience', 'Gradual safe delivery', 'No password needed'],
        sort_order: 2,
        is_active: 1,
      },
      {
        title: '2K Followers',
        price: 1890,
        features: ['100% Sri Lankan audience', 'Gradual safe delivery', 'No password needed'],
        sort_order: 3,
        is_active: 1,
      },
      {
        title: '5K Followers',
        price: 2990,
        badge: 'BEST VALUE',
        features: ['100% Sri Lankan audience', 'Priority start', 'No password needed'],
        sort_order: 4,
        is_active: 1,
      },
    ],
  },
  {
    slug: 'fb-monetize-followers',
    title: 'FB Followers · Monetize Audience',
    emoji: '💸',
    platform: 'facebook',
    accent: 'emerald',
    tagline: 'Monetization friendly audience (N/W/B)',
    note: 'Facebook monetization කරන pages සඳහා නිර්දේශිතයි.',
    sort_order: 2,
    is_active: 1,
    packages: [
      {
        title: '2K Followers',
        price: 950,
        features: ['Monetization-safe audience', 'N / W / B profiles', 'No password needed'],
        sort_order: 1,
        is_active: 1,
      },
      {
        title: '3K Followers',
        price: 1690,
        features: ['Monetization-safe audience', 'N / W / B profiles', 'No password needed'],
        sort_order: 2,
        is_active: 1,
      },
      {
        title: '5K Followers',
        price: 1990,
        badge: 'POPULAR',
        features: ['Monetization-safe audience', 'N / W / B profiles', 'Helps unlock in-stream ads'],
        sort_order: 3,
        is_active: 1,
      },
      {
        title: '10K Followers',
        price: 3890,
        badge: 'BEST VALUE',
        features: ['Monetization-safe audience', 'N / W / B profiles', 'Helps unlock in-stream ads'],
        sort_order: 4,
        is_active: 1,
      },
    ],
  },
  {
    slug: 'fb-monetization-views',
    title: 'Facebook Monetization Views Promotion',
    emoji: '📈',
    platform: 'facebook',
    accent: 'violet',
    tagline: 'ප්‍රොමොශන් · Boost video views & watch time',
    note: 'Video link එක WhatsApp එකේ යවන්න.',
    sort_order: 3,
    is_active: 1,
    packages: [
      {
        title: '15K Views',
        price: 1490,
        features: ['Fast start', 'Monetization-safe views', 'Works on public videos'],
        sort_order: 1,
        is_active: 1,
      },
      {
        title: '55K Views',
        price: 2750,
        features: ['Fast start', 'Monetization-safe views', 'Works on public videos'],
        sort_order: 2,
        is_active: 1,
      },
      {
        title: '75K Views',
        price: 3490,
        badge: 'POPULAR',
        features: ['Fast start', 'Monetization-safe views', 'Watch-time boost'],
        sort_order: 3,
        is_active: 1,
      },
      {
        title: '150K Views',
        price: 4890,
        features: ['Fast start', 'Monetization-safe views', 'Watch-time boost'],
        sort_order: 4,
        is_active: 1,
      },
      {
        title: '300K Views',
        price: 9590,
        badge: 'BEST VALUE',
        features: ['Priority start', 'Monetization-safe views', 'Watch-time boost'],
        sort_order: 5,
        is_active: 1,
      },
    ],
  },
  {
    slug: 'tiktok-sl-packages',
    title: 'TikTok Packages Sri Lanka',
    emoji: '💨',
    platform: 'tiktok',
    accent: 'slate',
    tagline: 'Guess Likes + Views · බහින් නෑ 💨',
    note: '100% Sri Lanka Views 🇱🇰 — හැම package එකකම FREE views එක්ක.',
    sort_order: 4,
    is_active: 1,
    packages: [
      {
        title: '550 Likes',
        price: 1499,
        features: ['1,000 Views FREE 🥳', 'Guess likes', '100% Sri Lanka views'],
        sort_order: 1,
        is_active: 1,
      },
      {
        title: '750 Likes',
        price: 1690,
        features: ['3,000 Views FREE 🥳', 'Guess likes', '100% Sri Lanka views'],
        sort_order: 2,
        is_active: 1,
      },
      {
        title: '950 Likes',
        price: 1790,
        badge: 'POPULAR',
        features: ['6,000 Views FREE 🥳', 'Guess likes', '100% Sri Lanka views'],
        sort_order: 3,
        is_active: 1,
      },
      {
        title: '1K Likes',
        price: 2990,
        badge: 'BEST VALUE',
        features: ['12,000 Views FREE 🥳', 'Guess likes', '100% Sri Lanka views'],
        sort_order: 4,
        is_active: 1,
      },
    ],
  },
  {
    slug: 'fb-likes-comments',
    title: 'Facebook Likes & Comments',
    emoji: '🔥',
    platform: 'facebook',
    accent: 'pink',
    tagline: 'Sri Lankan engagement for your posts',
    note: 'Post link එක WhatsApp එකේ යවන්න.',
    sort_order: 5,
    is_active: 1,
    packages: [
      {
        title: '200 Comments',
        price: 1900,
        badge: 'HOT',
        features: ['100% Sri Lankan commenters', 'Custom or random comments', 'Safe delivery'],
        sort_order: 1,
        is_active: 1,
      },
      {
        title: '500 Post Likes',
        price: 1800,
        features: ['Sri Lankan profiles', 'Fast start', 'No password needed'],
        sort_order: 2,
        is_active: 1,
      },
    ],
  },
];

export const DEFAULT_SL_DATA = {
  settings: DEFAULT_SL_SETTINGS,
  categories: DEFAULT_SL_CATEGORIES,
};
