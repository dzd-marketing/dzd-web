import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search, RefreshCw, Check, CheckCheck, Copy, ChevronDown, Info,
  MessageCircle, Package as PackageIcon, SearchX,
} from 'lucide-react';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { SriLankaFlag } from '../components/SriLankaFlag';
import {
  DEFAULT_SL_DATA,
  SL_WHATSAPP_NUMBER,
} from './slPackageDefaults';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  🇱🇰 SRI LANKAN AUDIENCE SERVICES — dashboard page
 *
 *  Design follows the house style of ServicesPageView / OrdersPageView:
 *   • flat full-bleed page header (eyebrow + h1 + subtitle + actions) that
 *     collapses on scroll-down and is replaced by a slim sticky chip strip —
 *     no gradient hero card, no floating card bars, no snap-scroll rows
 *   • one search field, one platform picker (circular icons), one WhatsApp
 *     button, one Refresh button — nothing duplicated
 *   • categories are plain white/dark containers (rounded-[2.5rem]) with a slim
 *     tinted header row, packages are the same cards the services list uses
 *   • on phones the category header row is a tap-to-expand accordion; tablet
 *     and desktop stay fully expanded
 *
 *  Data comes from GET /api/sl-packages (admin-editable), falling back to the
 *  localStorage cache and then to the bundled defaults.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Config ──────────────────────────────────────────────────────────────────
const API_BASE = (import.meta.env.VITE_API_URL || 'https://api.dzd-marketing.site/api').replace(/\/$/, '');
const CACHE_KEY = 'dzd_sl_packages_cache_v1';

// ─── Types ───────────────────────────────────────────────────────────────────
type SlPackage = {
  id?: number;
  title: string;
  price: number;
  old_price?: number | null;
  badge?: string | null;
  features?: string[] | string | null;
  note?: string | null;
  sort_order?: number;
  is_active?: number;
};

type SlCategory = {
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
};

type SlSettings = {
  page_title?: string;
  page_subtitle?: string;
  whatsapp_number?: string;
  whatsapp_label?: string;
  currency_symbol?: string;
  notice?: string;
  page_active?: number;
  updated_at?: string;
};

// ─── Accent themes (full class strings — Tailwind CDN friendly) ───────────────
type Accent = {
  text: string;     // icon / check colour
  soft: string;     // tinted chip: bg + border + text
  badge: string;    // solid pill
  bullet: string;   // feature bullet
  price: string;    // price colour
  ring: string;     // card hover border
};

const ACCENTS: Record<string, Accent> = {
  blue: {
    text: 'text-blue-600 dark:text-blue-400',
    soft: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
    badge: 'bg-blue-600 text-white',
    bullet: 'text-blue-600 bg-blue-500/10 border-blue-500/20',
    price: 'text-blue-600 dark:text-blue-400',
    ring: 'hover:border-blue-400/60 dark:hover:border-blue-400/40',
  },
  emerald: {
    text: 'text-emerald-600 dark:text-emerald-400',
    soft: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-600 text-white',
    bullet: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
    price: 'text-emerald-600 dark:text-emerald-400',
    ring: 'hover:border-emerald-400/60 dark:hover:border-emerald-400/40',
  },
  violet: {
    text: 'text-violet-600 dark:text-violet-400',
    soft: 'bg-violet-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400',
    badge: 'bg-violet-600 text-white',
    bullet: 'text-violet-600 bg-violet-500/10 border-violet-500/20',
    price: 'text-violet-600 dark:text-violet-400',
    ring: 'hover:border-violet-400/60 dark:hover:border-violet-400/40',
  },
  pink: {
    text: 'text-pink-600 dark:text-pink-400',
    soft: 'bg-pink-500/10 border-pink-500/20 text-pink-600 dark:text-pink-400',
    badge: 'bg-pink-600 text-white',
    bullet: 'text-pink-600 bg-pink-500/10 border-pink-500/20',
    price: 'text-pink-600 dark:text-pink-400',
    ring: 'hover:border-pink-400/60 dark:hover:border-pink-400/40',
  },
  amber: {
    text: 'text-amber-600 dark:text-amber-400',
    soft: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-500 text-white',
    bullet: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
    price: 'text-amber-600 dark:text-amber-400',
    ring: 'hover:border-amber-400/60 dark:hover:border-amber-400/40',
  },
  slate: {
    text: 'text-slate-700 dark:text-cyan-300',
    soft: 'bg-slate-900/10 border-slate-900/20 text-slate-700 dark:bg-cyan-500/10 dark:border-cyan-500/20 dark:text-cyan-300',
    badge: 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-900',
    bullet: 'text-slate-700 bg-slate-900/10 border-slate-900/20 dark:text-cyan-300 dark:bg-cyan-500/10 dark:border-cyan-500/20',
    price: 'text-slate-800 dark:text-cyan-300',
    ring: 'hover:border-slate-400/60 dark:hover:border-cyan-400/40',
  },
};
const DEFAULT_ACCENT = ACCENTS.blue;
const getAccent = (key?: string | null): Accent => (key && ACCENTS[key]) || DEFAULT_ACCENT;

// ─── Platform icons ──────────────────────────────────────────────────────────
const PlatformGlyph = ({ platform, size = 18 }: { platform: string; size?: number }) => {
  const p = (platform || '').toLowerCase();
  if (p.includes('tiktok'))
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.33 6.33 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
      </svg>
    );
  if (p.includes('instagram') || p.includes('ig '))
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.645.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 1.618 6.78 6.98 6.98C8.741 23.986 9.149 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-1.698 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    );
  if (p.includes('youtube'))
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  if (p.includes('whatsapp')) return <MessageCircle size={size} />;
  // Default = Facebook
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
};

const platformLabel = (p: string) => {
  const s = (p || '').toLowerCase();
  if (s.includes('tiktok')) return 'TikTok';
  if (s.includes('instagram')) return 'Instagram';
  if (s.includes('youtube')) return 'YouTube';
  if (s.includes('whatsapp')) return 'WhatsApp';
  if (s.includes('facebook')) return 'Facebook';
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Other';
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const toNumber = (v: any): number => {
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
};

const formatFeatures = (f: any): string[] => {
  if (!f) return [];
  if (Array.isArray(f)) return f.map(String).filter(Boolean);
  try {
    const parsed = JSON.parse(String(f));
    if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
  } catch {
    /* not JSON — fall through to separator split */
  }
  return String(f)
    .split('|')
    .map(s => s.trim())
    .filter(Boolean);
};

const isActive = (row: any) => row?.is_active === undefined || row?.is_active === null || Number(row.is_active) === 1;

const normalizeData = (raw: any): { settings: SlSettings; categories: SlCategory[] } => {
  const src = raw?.data ?? raw ?? {};
  const settings: SlSettings = { ...DEFAULT_SL_DATA.settings, ...(src.settings || {}) };

  const categories: SlCategory[] = (Array.isArray(src.categories) ? src.categories : [])
    .filter(isActive)
    .map((c: any) => ({
      ...c,
      platform: c.platform || 'facebook',
      accent: c.accent || 'blue',
      packages: (Array.isArray(c.packages) ? c.packages : [])
        .filter(isActive)
        .map((p: any) => ({ ...p, features: formatFeatures(p.features), price: toNumber(p.price) }))
        .sort((a: any, b: any) => toNumber(a.sort_order) - toNumber(b.sort_order)),
    }))
    .filter((c: SlCategory) => c.packages.length > 0)
    .sort((a: any, b: any) => toNumber(a.sort_order) - toNumber(b.sort_order));

  return { settings, categories };
};

const cleanWhatsAppNumber = (raw?: string) => String(raw || SL_WHATSAPP_NUMBER).replace(/\D/g, '');

const displayWhatsAppNumber = (raw?: string) => {
  const digits = cleanWhatsAppNumber(raw);
  if (digits.length === 11 && digits.startsWith('94'))
    return `+94 ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  return `+${digits}`;
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function SriLankaServicesView({ user, scrollContainerRef }: any) {
  const [categories, setCategories] = useState<SlCategory[]>([]);
  const [settings, setSettings] = useState<SlSettings>(DEFAULT_SL_DATA.settings);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'live' | 'cached' | 'default'>('default');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [activePlatform, setActivePlatform] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // header collapses on scroll-down (same behaviour as ServicesPageView)
  const [showHeader, setShowHeader] = useState(true);
  const lastScrollY = useRef(0);

  // Admin can switch the whole page off from dzd-admin → SL Packages → Page settings
  const pagePaused = Number(settings.page_active ?? 1) === 0;

  // ── Mobile accordion ────────────────────────────────────────────────────────
  // On phones each category header row is tappable: it expands / collapses its
  // packages so the page stays short. Tablet + desktop stay fully expanded.
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = () => setIsMobile(!!mq.matches);
    apply();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    mq.addListener?.(apply);   // Safari < 14
    return () => mq.removeListener?.(apply);
  }, []);

  // searching / filtering always reveals every match, even on mobile
  const filtering = searchTerm.trim().length > 0 || activePlatform !== 'All';

  const isCategoryOpen = (slug: string, index: number) => {
    if (!isMobile) return true;              // md and up: always expanded
    if (filtering) return true;              // don't hide search results
    const stored = collapsed[slug];
    if (stored !== undefined) return !stored;
    return index === 0;                      // first category open by default
  };

  const toggleCategory = (slug: string, index: number) => {
    if (!isMobile || filtering) return;
    const nowOpen = isCategoryOpen(slug, index);
    setCollapsed(prev => ({ ...prev, [slug]: nowOpen }));
  };

  // ── Load packages ────────────────────────────────────────────────────────
  const loadPackages = useCallback(async (isRefresh = false) => {
    if (isRefresh) setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/sl-packages`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`API responded ${res.status}`);
      const json = await res.json();
      if (json?.success === false) throw new Error(json.error || 'API error');

      const normalized = normalizeData(json);
      if (!normalized.categories.length) throw new Error('No active packages returned');

      setCategories(normalized.categories);
      setSettings(normalized.settings);
      setSource('live');
      setLastUpdated(new Date());
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ ...normalized, ts: Date.now() }));
      } catch { /* storage full / private mode */ }
    } catch (err) {
      console.warn('SL packages API unavailable, falling back to cached/default list:', err);
      let cached: any = null;
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) cached = JSON.parse(raw);
      } catch { cached = null; }

      if (cached?.categories?.length) {
        const normalized = normalizeData(cached);
        setCategories(normalized.categories);
        setSettings(normalized.settings);
        setSource('cached');
        setLastUpdated(cached.ts ? new Date(cached.ts) : null);
      } else {
        const normalized = normalizeData(DEFAULT_SL_DATA);
        setCategories(normalized.categories);
        setSettings(normalized.settings);
        setSource('default');
        setLastUpdated(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPackages(); }, [loadPackages]);

  // ── Header collapse on scroll (dashboard scrolls inside <main>) ───────────
  useEffect(() => {
    const el = scrollContainerRef?.current;
    const onScroll = (y: number) => {
      setShowHeader(!(y > lastScrollY.current && y > 80));
      lastScrollY.current = y;
    };

    if (el) {
      const handler = () => onScroll(el.scrollTop);
      handler();
      el.addEventListener('scroll', handler, { passive: true });
      return () => el.removeEventListener('scroll', handler);
    }
    const winHandler = () => onScroll(window.scrollY);
    winHandler();
    window.addEventListener('scroll', winHandler, { passive: true });
    return () => window.removeEventListener('scroll', winHandler);
  }, [scrollContainerRef, loading, categories.length]);

  // ── Derived data ─────────────────────────────────────────────────────────
  const platforms = useMemo(() => {
    const list: string[] = [];
    categories.forEach(c => {
      const label = platformLabel(c.platform);
      if (!list.includes(label)) list.push(label);
    });
    return list;
  }, [categories]);

  const totalPackages = useMemo(
    () => categories.reduce((n, c) => n + c.packages.length, 0),
    [categories]
  );

  const visibleCategories = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return categories
      .map(c => {
        const matchPlatform =
          activePlatform === 'All' || platformLabel(c.platform) === activePlatform;
        if (!matchPlatform) return null;
        if (!q) return c;
        const catHit =
          c.title.toLowerCase().includes(q) ||
          (c.tagline || '').toLowerCase().includes(q) ||
          (c.slug || '').toLowerCase().includes(q);
        const pkgs = c.packages.filter(
          p =>
            catHit ||
            p.title.toLowerCase().includes(q) ||
            (p.badge || '').toLowerCase().includes(q) ||
            formatFeatures(p.features).join(' ').toLowerCase().includes(q)
        );
        return pkgs.length ? { ...c, packages: pkgs } : null;
      })
      .filter(Boolean) as SlCategory[];
  }, [categories, searchTerm, activePlatform]);

  const visibleCount = useMemo(
    () => visibleCategories.reduce((n, c) => n + c.packages.length, 0),
    [visibleCategories]
  );

  // ── Actions ──────────────────────────────────────────────────────────────
  const currency = settings.currency_symbol || 'Rs.';
  const priceText = (n: number) => `${currency} ${Math.round(toNumber(n)).toLocaleString('en-US')}/=`;

  const buildOrderMessage = (category: SlCategory, pkg: SlPackage) => {
    const who = user?.username || user?.full_name || user?.name || '';
    const bonus = formatFeatures(pkg.features).find(f => /free/i.test(f)) || '';
    const lines = [
      '🇱🇰 *New Order — DzD Marketing*',
      '━━━━━━━━━━━━━━━━',
      `📦 Package  : ${pkg.title}`,
      `📂 Service  : ${category.title}`,
    ];
    if (bonus) lines.push(`🎁 Bonus    : ${bonus}`);
    lines.push(`💰 Price    : ${priceText(pkg.price)}`);
    if (who) lines.push(`👤 Name     : ${who}`);
    lines.push('🔗 Link     : ');
    lines.push('━━━━━━━━━━━━━━━━');
    lines.push('මම මේ package එක ගන්නම් — please confirm කරන්න. 🚀');
    return lines.join('\n');
  };

  const handleBuy = (category: SlCategory, pkg: SlPackage) => {
    const number = cleanWhatsAppNumber(settings.whatsapp_number);
    const text = encodeURIComponent(buildOrderMessage(category, pkg));
    window.open(`https://wa.me/${number}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleGeneralChat = () => {
    const number = cleanWhatsAppNumber(settings.whatsapp_number);
    const text = encodeURIComponent(
      `🇱🇰 *DzD Marketing — Sri Lanka Audience Services*\n\nHi! මම ඔයාලගේ SL packages ගැන විස්තර දැනගන්න කැමතියි. 💬`
    );
    window.open(`https://wa.me/${number}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch { /* clipboard blocked */ }
  };

  const clearFilters = () => { setSearchTerm(''); setActivePlatform('All'); };

  const scrollToTop = () => {
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Sub-components ───────────────────────────────────────────────────────
  const PackageCard = ({ category, pkg, accent }: { category: SlCategory; pkg: SlPackage; accent: Accent }) => {
    const key = `${category.slug}-${pkg.id ?? pkg.title}`;
    const features = formatFeatures(pkg.features);
    const badge = (pkg.badge || '').trim();
    const oldPrice = toNumber(pkg.old_price);
    const hasDiscount = oldPrice > 0 && oldPrice > toNumber(pkg.price);

    return (
      <div
        className={`flex flex-col bg-white dark:bg-white/5 p-4 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm transition-all hover:shadow-md ${accent.ring}`}
      >
        <div className="flex justify-between items-start gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${accent.soft}`}>
                {platformLabel(category.platform)} · SL
              </span>
              {badge && (
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${accent.badge}`}>
                  {badge}
                </span>
              )}
            </div>
            <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug break-words">
              {pkg.title}
            </h4>
          </div>
          <button
            onClick={() => handleCopy(key, `${pkg.title} — ${priceText(pkg.price)}`)}
            title="Copy package"
            aria-label="Copy package"
            className="shrink-0 w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-400 hover:text-blue-600 hover:border-blue-300 transition-all active:scale-95 flex items-center justify-center"
          >
            {copiedId === key ? <CheckCheck size={14} className="text-green-600" /> : <Copy size={13} />}
          </button>
        </div>

        {features.length > 0 && (
          <ul className="space-y-1.5 mb-3 flex-1">
            {features.map((f, i) => {
              const isBonus = /free/i.test(f);
              return (
                <li key={i} className="flex items-start gap-2">
                  <span className={`mt-[3px] w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                    isBonus ? 'text-green-600 bg-green-500/10 border-green-500/20' : accent.bullet
                  }`}>
                    <Check size={9} strokeWidth={4} />
                  </span>
                  <span className={`text-[11px] font-medium leading-snug ${
                    isBonus ? 'text-green-700 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {f}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {pkg.note && (
          <p className="mb-3 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-lg px-2.5 py-1.5 leading-relaxed">
            {pkg.note}
          </p>
        )}

        <div className="flex justify-between items-center gap-3 pt-3 mt-auto border-t border-slate-100 dark:border-white/5">
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Price</p>
            <p className={`text-base font-black tracking-tight ${accent.price}`}>
              {currency} {Math.round(toNumber(pkg.price)).toLocaleString('en-US')}
              <span className="text-[11px] font-bold text-slate-400">/=</span>
            </p>
            {hasDiscount && (
              <p className="text-[10px] font-bold text-slate-400 line-through leading-none mt-0.5">
                {currency} {Math.round(oldPrice).toLocaleString('en-US')}
              </p>
            )}
          </div>
          <button
            onClick={() => handleBuy(category, pkg)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-xs transition-all active:scale-95 shadow-md shrink-0"
          >
            <WhatsAppIcon size={14} />
            <span>Buy</span>
          </button>
        </div>
      </div>
    );
  };

  const Skeleton = () => (
    <div className="space-y-4">
      {[0, 1].map(g => (
        <div key={g} className="bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="h-[68px] bg-slate-50 dark:bg-white/[0.03] border-b border-slate-100 dark:border-white/5 animate-pulse" />
          <div className="p-4 md:p-6 grid gap-3 md:gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-44 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      {/* ── Main Header ────────────────────────────────────────────────────── */}
      <div className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${
        showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'
      }`}>
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  {loading ? '—' : `${totalPackages} SL PACKAGES`}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                <SriLankaFlag size={13} rounded="rounded-[3px]" />
                {!loading && source !== 'live' && (
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                    Saved list{lastUpdated ? ` · ${lastUpdated.toLocaleString()}` : ''}
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                {settings.page_title || 'Sri Lanka Audience Services'}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
                {settings.page_subtitle || DEFAULT_SL_DATA.settings.page_subtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 mt-2 md:mt-0">
              <button
                onClick={handleGeneralChat}
                title={settings.whatsapp_label || displayWhatsAppNumber(settings.whatsapp_number)}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-xl text-green-600 dark:text-green-400 font-bold text-sm hover:bg-green-100 dark:hover:bg-green-500/20 transition-all active:scale-95"
              >
                <WhatsAppIcon size={15} />
                <span>WhatsApp</span>
              </button>
              <button
                onClick={() => loadPackages(true)}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95 disabled:opacity-60"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span className="text-xs font-black uppercase tracking-widest">Refresh</span>
              </button>
            </div>
          </div>

          {/* admin notice */}
          {settings.notice && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 leading-relaxed">
                {settings.notice}
              </p>
            </div>
          )}

          {/* Search */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
                size={18}
              />
              <input
                type="text"
                placeholder="Search packages (e.g. followers, views, 5K)..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
            {filtering && (
              <button
                onClick={clearFilters}
                className="flex items-center justify-center gap-2 px-5 py-3.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-500 hover:text-rose-500 hover:border-rose-300 transition-all active:scale-95"
              >
                Clear
              </button>
            )}
          </div>

          {/* Platform Icons - Circular */}
          {!loading && platforms.length > 0 && (
            <div className="flex items-center gap-6 overflow-x-auto pb-2 no-scrollbar pt-2 pl-[3px]">
              <button
                onClick={() => setActivePlatform('All')}
                className={`flex flex-col items-center gap-1.5 transition-all shrink-0 group ${
                  activePlatform === 'All' ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                  activePlatform === 'All'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-110'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-blue-600 group-hover:text-white group-hover:scale-110'
                }`}>
                  <div className="grid grid-cols-2 gap-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                    <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                    <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                    <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                  </div>
                </div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${
                  activePlatform === 'All' ? 'text-blue-600' : 'text-slate-500 dark:text-slate-400'
                }`}>
                  All
                </span>
                <span className={`text-[10px] font-bold text-slate-400 dark:text-slate-500 ${
                  activePlatform === 'All' ? 'text-blue-600/70' : ''
                }`}>
                  {totalPackages}
                </span>
              </button>

              {platforms.map(p => {
                const count = categories
                  .filter(c => platformLabel(c.platform) === p)
                  .reduce((n, c) => n + c.packages.length, 0);
                const isActiveP = activePlatform === p;
                const glyphPlatform = (categories.find(c => platformLabel(c.platform) === p)?.platform) || p;
                return (
                  <button
                    key={p}
                    onClick={() => setActivePlatform(p)}
                    className={`flex flex-col items-center gap-1.5 transition-all shrink-0 group ${
                      isActiveP ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isActiveP
                        ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30 scale-110'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-violet-600 group-hover:text-white group-hover:scale-110'
                    }`}>
                      <PlatformGlyph platform={glyphPlatform} size={19} />
                    </div>
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${
                      isActiveP ? 'text-violet-600' : 'text-slate-500 dark:text-slate-400'
                    }`}>
                      {p}
                    </span>
                    <span className={`text-[10px] font-bold text-slate-400 dark:text-slate-500 ${
                      isActiveP ? 'text-violet-600/70' : ''
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Sticky Mini Header ──────────────────────────────────────────────── */}
      {!showHeader && (
        <div className="sticky top-0 z-30 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center gap-3 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActivePlatform('All')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all shrink-0 ${
                activePlatform === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10'
              }`}
            >
              All
            </button>
            {platforms.map(p => {
              const isActiveP = activePlatform === p;
              return (
                <button
                  key={p}
                  onClick={() => setActivePlatform(p)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all shrink-0 ${
                    isActiveP
                      ? 'bg-violet-600 text-white'
                      : 'bg-white dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={scrollToTop}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black bg-white dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10 hover:text-blue-600 transition-all shrink-0"
            >
              <ChevronDown size={12} className="rotate-180" />
              Top
            </button>
          </div>
        </div>
      )}

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div className="mt-4 pt-1 space-y-4">
        {loading ? (
          <Skeleton />
        ) : pagePaused ? (
          <div className="bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 shadow-sm py-16 text-center">
            <SriLankaFlag size={30} rounded="rounded-md" className="mx-auto" />
            <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-300 mt-3 tracking-widest">
              Package list temporarily paused
            </p>
            <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-2 max-w-md mx-auto px-6 leading-relaxed">
              අපි දැන් SL packages ටික update කරනවා. Latest prices & packages WhatsApp එකෙන් අහන්න.
            </p>
            <button
              onClick={handleGeneralChat}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-xs transition-all active:scale-95 shadow-md"
            >
              <WhatsAppIcon size={14} />
              <span>Ask on WhatsApp</span>
            </button>
          </div>
        ) : visibleCategories.length === 0 ? (
          <div className="flex flex-col items-center gap-4 mt-10 mb-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-400">
              <SearchX size={22} />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-300">
                No packages match
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-1">
                Try a different keyword, or ask us for a custom quantity.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-bold text-slate-500 hover:text-blue-600 transition-all active:scale-95"
              >
                Clear filters
              </button>
              <button
                onClick={handleGeneralChat}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-xs transition-all active:scale-95 shadow-md"
              >
                <WhatsAppIcon size={14} />
                <span>Custom package</span>
              </button>
            </div>
          </div>
        ) : (
          visibleCategories.map((category, ci) => {
            const accent = getAccent(category.accent);
            const open = isCategoryOpen(category.slug, ci);
            const collapsible = isMobile && !filtering;
            return (
              <section
                key={category.id ?? category.slug}
                id={`sl-cat-${category.slug}`}
                className="bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm"
              >
                {/* category header row */}
                <button
                  type="button"
                  onClick={() => toggleCategory(category.slug, ci)}
                  aria-expanded={open}
                  aria-controls={`sl-cat-body-${category.slug}`}
                  className={`w-full text-left px-5 md:px-6 py-4 flex items-center gap-3 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] transition-colors ${
                    collapsible ? 'hover:bg-slate-100/70 dark:hover:bg-white/[0.04] cursor-pointer' : 'cursor-default'
                  } ${open ? '' : 'border-b-0'}`}
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent.soft}`}>
                    <PlatformGlyph platform={category.platform} size={18} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm md:text-base font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        {category.title}
                      </h2>
                      {category.emoji && <span className="text-sm leading-none">{category.emoji}</span>}
                    </div>
                    {category.tagline && (
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate md:whitespace-normal">
                        {category.tagline}
                      </p>
                    )}
                  </div>

                  <span className={`hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border shrink-0 ${accent.soft}`}>
                    <PackageIcon size={11} />
                    {category.packages.length}
                  </span>

                  {collapsible && (
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-slate-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
                    />
                  )}
                </button>

                {/* packages */}
                {open && (
                  <div id={`sl-cat-body-${category.slug}`} className="animate-fade-in">
                    {category.note && (
                      <div className="px-5 md:px-6 pt-4">
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                          <Info size={13} className={`${accent.text} shrink-0 mt-0.5`} />
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                            {category.note}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="p-4 md:p-6">
                      <div className="grid gap-3 md:gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {category.packages.map((pkg, i) => (
                          <PackageCard
                            key={pkg.id ?? `${category.slug}-${i}`}
                            category={category}
                            pkg={pkg}
                            accent={accent}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            );
          })
        )}

        {/* footer line — one quiet row, no marketing blocks */}
        {!loading && !pagePaused && visibleCategories.length > 0 && (
          <p className="text-center text-[10px] font-medium text-slate-400 dark:text-slate-500 pt-2 pb-4">
            {visibleCount} of {totalPackages} packages shown · prices in {currency.replace('.', '')} ·
            orders are confirmed on WhatsApp {displayWhatsAppNumber(settings.whatsapp_number)}
          </p>
        )}
      </div>
    </div>
  );
}
