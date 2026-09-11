import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search, RefreshCw, Loader2, Check, Zap, ShieldCheck, Clock, Users,
  MessageCircle, Sparkles, ChevronUp, ChevronDown, Info, Globe, Star, TrendingUp,
  BadgeCheck, Wallet, ArrowRight, Copy, CheckCheck, Package
} from 'lucide-react';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { SriLankaFlag, SriLankaFlagWide } from '../components/SriLankaFlag';
import {
  DEFAULT_SL_DATA,
  SL_WHATSAPP_NUMBER,
} from './slPackageDefaults';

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
  gradient: string;    // category header
  glow: string;        // soft blob behind header
  text: string;
  chipBg: string;
  iconBg: string;
  ring: string;
  badge: string;
  bullet: string;
};

const ACCENTS: Record<string, Accent> = {
  blue: {
    gradient: 'from-blue-600 via-blue-500 to-indigo-600',
    glow: 'bg-blue-500/25',
    text: 'text-blue-600 dark:text-blue-400',
    chipBg: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
    iconBg: 'bg-blue-600',
    ring: 'hover:border-blue-400/60 dark:hover:border-blue-400/40',
    badge: 'bg-blue-600 text-white',
    bullet: 'text-blue-600 bg-blue-500/10 border-blue-500/20',
  },
  emerald: {
    gradient: 'from-emerald-600 via-emerald-500 to-teal-600',
    glow: 'bg-emerald-500/25',
    text: 'text-emerald-600 dark:text-emerald-400',
    chipBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
    iconBg: 'bg-emerald-600',
    ring: 'hover:border-emerald-400/60 dark:hover:border-emerald-400/40',
    badge: 'bg-emerald-600 text-white',
    bullet: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
  },
  violet: {
    gradient: 'from-violet-600 via-purple-500 to-fuchsia-600',
    glow: 'bg-violet-500/25',
    text: 'text-violet-600 dark:text-violet-400',
    chipBg: 'bg-violet-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400',
    iconBg: 'bg-violet-600',
    ring: 'hover:border-violet-400/60 dark:hover:border-violet-400/40',
    badge: 'bg-violet-600 text-white',
    bullet: 'text-violet-600 bg-violet-500/10 border-violet-500/20',
  },
  pink: {
    gradient: 'from-pink-600 via-rose-500 to-orange-500',
    glow: 'bg-pink-500/25',
    text: 'text-pink-600 dark:text-pink-400',
    chipBg: 'bg-pink-500/10 border-pink-500/20 text-pink-600 dark:text-pink-400',
    iconBg: 'bg-pink-600',
    ring: 'hover:border-pink-400/60 dark:hover:border-pink-400/40',
    badge: 'bg-pink-600 text-white',
    bullet: 'text-pink-600 bg-pink-500/10 border-pink-500/20',
  },
  amber: {
    gradient: 'from-amber-500 via-orange-500 to-red-500',
    glow: 'bg-amber-500/25',
    text: 'text-amber-600 dark:text-amber-400',
    chipBg: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
    iconBg: 'bg-amber-500',
    ring: 'hover:border-amber-400/60 dark:hover:border-amber-400/40',
    badge: 'bg-amber-500 text-white',
    bullet: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
  },
  slate: {
    gradient: 'from-slate-900 via-slate-800 to-cyan-700',
    glow: 'bg-cyan-500/20',
    text: 'text-slate-800 dark:text-cyan-300',
    chipBg: 'bg-slate-900/10 border-slate-900/20 text-slate-800 dark:bg-cyan-500/10 dark:border-cyan-500/20 dark:text-cyan-300',
    iconBg: 'bg-slate-900',
    ring: 'hover:border-slate-500/60 dark:hover:border-cyan-400/40',
    badge: 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-900',
    bullet: 'text-slate-800 bg-slate-900/10 border-slate-900/20 dark:text-cyan-300 dark:bg-cyan-500/10 dark:border-cyan-500/20',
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
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
      </svg>
    );
  if (p.includes('instagram') || p.includes('ig '))
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 1.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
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
    /* not JSON — fall through to comma split */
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
  const [showStickyBar, setShowStickyBar] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  // Admin can switch the whole page off from dzd-admin → SL Packages → Page settings
  const pagePaused = Number(settings.page_active ?? 1) === 0;

  // ── Mobile accordion ────────────────────────────────────────────────────────
  // On phones each category header is tappable: it expands / collapses its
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
    // Safari < 14
    mq.addListener?.(apply);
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

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    categories.forEach(c => { next[c.slug] = false; });
    setCollapsed(next);
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    categories.forEach(c => { next[c.slug] = true; });
    setCollapsed(next);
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

  // ── Sticky compact bar on scroll (dashboard scrolls inside <main>) ────────
  useEffect(() => {
    const el = scrollContainerRef?.current;
    if (!el) return;
    const onScroll = () => setShowStickyBar(el.scrollTop > 260);
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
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

  const startingPrice = useMemo(() => {
    const prices = categories.flatMap(c => c.packages.map(p => p.price)).filter(p => p > 0);
    return prices.length ? Math.min(...prices) : 0;
  }, [categories]);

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

  // used by the mobile "Expand all / Collapse all" control
  const allOpen = useMemo(
    () => visibleCategories.every((c, i) => isCategoryOpen(c.slug, i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleCategories, isMobile, filtering, collapsed]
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

  const scrollToTop = () => {
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Sub-components ───────────────────────────────────────────────────────
  const BuyButton = ({ category, pkg }: { category: SlCategory; pkg: SlPackage }) => (
    <button
      onClick={() => handleBuy(category, pkg)}
      className="group/buy relative w-full flex items-center justify-center gap-2 mt-3 sm:mt-4 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white font-black text-[10.5px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.15em] shadow-lg shadow-emerald-600/25 hover:shadow-xl hover:shadow-emerald-600/40 hover:brightness-110 active:scale-[0.97] transition-all overflow-hidden"
    >
      <span className="absolute inset-0 bg-white/0 group-hover/buy:bg-white/10 transition-colors" />
      <WhatsAppIcon size={16} className="relative" />
      <span className="relative">Buy on WhatsApp</span>
      <ArrowRight size={14} className="relative opacity-0 -ml-2 group-hover/buy:opacity-100 group-hover/buy:ml-0 transition-all" />
    </button>
  );

  const PackageCard = ({ category, pkg, accent, index }: { category: SlCategory; pkg: SlPackage; accent: Accent; index: number }) => {
    const key = `${category.slug}-${pkg.id ?? pkg.title}-${index}`;
    const features = formatFeatures(pkg.features);
    const badge = (pkg.badge || '').trim();
    const isTop = /best value|hot|popular/i.test(badge);
    const oldPrice = toNumber(pkg.old_price);

    return (
      <div
        className={`relative flex flex-col bg-white dark:bg-white/[0.04] border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 transition-all duration-300 sm:hover:-translate-y-1 hover:shadow-xl sm:hover:shadow-2xl hover:shadow-slate-900/10 dark:hover:shadow-black/40 ${
          isTop
            ? 'border-slate-300 dark:border-white/20 ring-1 ring-slate-200 dark:ring-white/10 ' + accent.ring
            : 'border-slate-200 dark:border-white/10 ' + accent.ring
        }`}
        style={{ animation: `fadeIn 0.35s ease-out ${Math.min(index * 45, 300)}ms both` }}
      >
        {badge && (
          <span
            className={`absolute -top-2 left-3.5 sm:-top-2.5 sm:left-5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[8px] sm:text-[9px] font-black uppercase tracking-[0.1em] sm:tracking-[0.14em] shadow-md ${accent.badge}`}
          >
            {badge}
          </span>
        )}

        <div className="flex items-start justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1">
          <div className="min-w-0">
            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] sm:tracking-[0.25em] text-slate-400 dark:text-slate-500 mb-0.5 sm:mb-1 truncate">
              {platformLabel(category.platform)} · SL
            </p>
            <h4 className="text-[13.5px] sm:text-lg md:text-xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              {pkg.title}
            </h4>
          </div>
          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl ${accent.iconBg} text-white flex items-center justify-center shadow-md shrink-0`}>
            <span className="flex sm:hidden"><PlatformGlyph platform={category.platform} size={15} /></span>
            <span className="hidden sm:flex"><PlatformGlyph platform={category.platform} size={18} /></span>
          </div>
        </div>

        <div className="mt-2 sm:mt-3 flex items-end gap-2 flex-wrap">
          <span className="text-xl sm:text-2xl md:text-[28px] font-black tracking-tighter text-slate-900 dark:text-white leading-none">
            {currency} {Math.round(toNumber(pkg.price)).toLocaleString('en-US')}
            <span className="text-sm font-bold text-slate-400 dark:text-slate-500">/=</span>
          </span>
          {oldPrice > 0 && oldPrice > toNumber(pkg.price) && (
            <span className="text-xs font-bold text-slate-400 line-through">
              {currency} {Math.round(oldPrice).toLocaleString('en-US')}
            </span>
          )}
        </div>

        {features.length > 0 && (
          <ul className="mt-3 sm:mt-4 space-y-1.5 sm:space-y-2 flex-1">
            {features.map((f, i) => {
              const isBonus = /free/i.test(f);
              return (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className={`mt-[1px] w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                      isBonus
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                        : accent.bullet
                    }`}
                  >
                    <Check size={10} strokeWidth={4} />
                  </span>
                  <span
                    className={`text-[10.5px] sm:text-[11px] font-semibold leading-snug ${
                      isBonus
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {pkg.note && (
          <p className="mt-2.5 sm:mt-3 text-[9.5px] sm:text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-lg sm:rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 leading-relaxed">
            {pkg.note}
          </p>
        )}

        <BuyButton category={category} pkg={pkg} />

        <button
          onClick={() => handleCopy(key, `${pkg.title} — ${priceText(pkg.price)}`)}
          className="mt-1.5 sm:mt-2 w-full flex items-center justify-center gap-1.5 text-[8.5px] sm:text-[9px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.18em] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        >
          {copiedId === key ? <CheckCheck size={11} /> : <Copy size={11} />}
          {copiedId === key ? 'Copied' : 'Copy package'}
        </button>
      </div>
    );
  };

  const TrustPill = ({ icon, label }: { icon: React.ReactNode; label: string }) => (
    <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm shrink-0">
      <span className="text-emerald-600 dark:text-emerald-400">{icon}</span>
      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.1em] sm:tracking-[0.14em] text-slate-600 dark:text-slate-300 whitespace-nowrap">
        {label}
      </span>
    </div>
  );

  const Skeleton = () => (
    <div className="space-y-6">
      {[0, 1].map(g => (
        <div key={g} className="bg-white dark:bg-white/[0.04] rounded-[2.5rem] border border-slate-200 dark:border-white/10 overflow-hidden">
          <div className="h-20 bg-slate-100 dark:bg-white/5 animate-pulse" />
          <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-56 rounded-3xl bg-slate-100 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-8 md:pb-4">
      {/* ══ HERO ══════════════════════════════════════════════════════════ */}
      <div
        ref={heroRef}
        className="relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.5rem] border border-slate-200 dark:border-white/10 bg-gradient-to-br from-[#2a0a12] via-[#131a33] to-[#020617] shadow-2xl shadow-slate-900/20"
      >
        {/* flag-coloured glow blobs */}
        <div className="absolute -top-24 -left-16 w-72 h-72 rounded-full bg-[#8d2029]/40 blur-3xl" />
        <div className="absolute -bottom-28 right-0 w-80 h-80 rounded-full bg-[#ffb700]/25 blur-3xl" />
        <div className="absolute top-10 right-1/3 w-56 h-56 rounded-full bg-[#005641]/30 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:26px_26px] opacity-[0.06]" />

        <div className="relative z-10 px-4 py-5 sm:px-6 sm:py-6 md:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 sm:gap-4 lg:gap-8">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 sm:gap-3 mb-2.5 sm:mb-4">
                <SriLankaFlagWide width={34} height={26} className="sm:!w-[42px] sm:!h-[32px]" />
                <span className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] sm:tracking-[0.22em] text-amber-200">
                  Sri Lankan Audience
                </span>
                <span className="flex items-center gap-1.5 text-[8px] sm:text-[9px] font-black uppercase tracking-[0.16em] sm:tracking-[0.2em] text-emerald-300 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
                </span>
              </div>

              <h1 className="text-[26px] sm:text-4xl md:text-5xl font-black tracking-tighter text-white leading-[1.02] sm:leading-[0.95]">
                {settings.page_title || 'Sri Lanka Audience Services'}
              </h1>
              <p className="mt-2 sm:mt-3 text-[12.5px] sm:text-sm md:text-base font-medium text-slate-300 max-w-2xl leading-snug sm:leading-relaxed">
                {settings.page_subtitle || DEFAULT_SL_DATA.settings.page_subtitle}
              </p>

              <div className="mt-4 sm:mt-5 flex items-center gap-2 sm:gap-3">
                <button
                  onClick={handleGeneralChat}
                  className="group flex-1 sm:flex-none flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-6 py-3 sm:py-3.5 rounded-2xl bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white font-black text-[11px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.15em] shadow-xl shadow-emerald-900/40 hover:shadow-emerald-500/40 hover:brightness-110 active:scale-95 transition-all"
                >
                  <WhatsAppIcon size={17} />
                  <span>Chat on WhatsApp</span>
                </button>
                <button
                  onClick={() => loadPackages(true)}
                  disabled={loading}
                  aria-label="Refresh packages"
                  className="flex items-center justify-center gap-2 px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl bg-white/[0.07] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 active:scale-95 transition-all backdrop-blur-sm shrink-0"
                >
                  <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                  <span className="hidden sm:inline text-[10px] font-black uppercase tracking-[0.18em]">Refresh</span>
                </button>
              </div>

              <p className="mt-2.5 sm:mt-3.5 flex items-center gap-2 flex-wrap text-[10px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-slate-400">
                <span>WhatsApp · {settings.whatsapp_label || displayWhatsAppNumber(settings.whatsapp_number)}</span>
                <span className="text-slate-600">•</span>
                <span className="text-amber-300">
                  From {currency} {startingPrice ? Math.round(startingPrice).toLocaleString('en-US') : '990'}/=
                </span>
              </p>
            </div>

            {/* quick stats — 2×2 grid on mobile, side card on desktop */}
            <div className="w-full lg:w-72 shrink-0 rounded-[1.5rem] lg:rounded-[2rem] bg-white/[0.06] border border-white/10 backdrop-blur-md px-3.5 py-3 sm:p-5 grid grid-cols-2 gap-x-3 gap-y-2.5 lg:block lg:space-y-4">
              <p className="hidden lg:block text-[9px] font-black uppercase tracking-[0.25em] text-slate-400">At a glance</p>
              {[
                { icon: <Package size={14} />, label: 'Packages', value: loading ? '—' : String(totalPackages) },
                { icon: <Globe size={14} />, label: 'Platforms', value: loading ? '—' : String(platforms.length) },
                { icon: <Users size={14} />, label: 'Audience', value: '100% SL' },
                { icon: <Clock size={14} />, label: 'Start time', value: '1–24 hrs' },
              ].map((row, i) => (
                <div key={i} className="flex items-center justify-between gap-2 lg:gap-3">
                  <span className="flex items-center gap-1.5 lg:gap-2 text-[10px] lg:text-[11px] font-bold text-slate-300 whitespace-nowrap">
                    <span className="text-amber-300">{row.icon}</span>
                    {row.label}
                  </span>
                  <span className="text-[11px] lg:text-xs font-black text-white whitespace-nowrap">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* notice */}
          {settings.notice && (
            <div className="mt-4 sm:mt-6 flex items-start gap-2.5 sm:gap-3 rounded-2xl bg-amber-400/10 border border-amber-300/20 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <Info size={15} className="text-amber-300 shrink-0 mt-0.5" />
              <p className="text-[10.5px] sm:text-xs font-semibold text-amber-100/90 leading-relaxed">
                {settings.notice}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ══ HOW IT WORKS ══════════════════════════════════════════════════ */}
      <div className="mt-4 sm:mt-6 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:snap-none">
        {[
          {
            step: '01',
            icon: <Sparkles size={17} />,
            title: 'Pick a package',
            desc: 'Choose the follower / view / like package that fits your goal.',
            color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20',
          },
          {
            step: '02',
            icon: <WhatsAppIcon size={17} />,
            title: 'WhatsApp opens',
            desc: 'Package name & price are pre-filled — just send your link.',
            color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
          },
          {
            step: '03',
            icon: <Zap size={17} />,
            title: 'Pay & we start',
            desc: 'Bank transfer / eZ Cash. Delivery starts within 1–24 hours.',
            color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
          },
        ].map((s, i) => (
          <div
            key={i}
            className="group relative min-w-[78%] sm:min-w-0 snap-start bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 sm:hover:-translate-y-1 hover:shadow-md sm:hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 ${s.color}`}>{s.icon}</div>
              <div className="min-w-0">
                <h3 className="text-[12px] sm:text-sm font-black uppercase tracking-wide text-slate-900 dark:text-white leading-tight">{s.title}</h3>
                <span className="text-[9px] font-black tracking-[0.3em] text-slate-300 dark:text-slate-600">STEP {s.step}</span>
              </div>
            </div>
            <p className="mt-2 sm:mt-3 text-[10.5px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* ══ TRUST STRIP ═══════════════════════════════════════════════════ */}
      <div className="mt-3 sm:mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
        <TrustPill icon={<SriLankaFlag size={13} rounded="rounded-[3px]" />} label="Real SL Audience" />
        <TrustPill icon={<ShieldCheck size={13} />} label="Safe & Gradual" />
        <TrustPill icon={<TrendingUp size={13} />} label="Monetization Friendly" />
        <TrustPill icon={<MessageCircle size={13} />} label="WhatsApp Support" />
        <TrustPill icon={<BadgeCheck size={13} />} label="Trusted Panel" />
      </div>

      {/* ══ STICKY COMPACT BAR ════════════════════════════════════════════ */}
      <div
        className={`sticky top-0 z-30 mt-4 sm:mt-6 transition-all duration-300 ${
          showStickyBar ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3 pointer-events-none'
        }`}
      >
        <div className="rounded-2xl bg-white/95 dark:bg-[#0b1220]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-lg px-3 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
          <SriLankaFlag size={20} className="shrink-0" />
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-700 dark:text-white whitespace-nowrap shrink-0">
            SL Audience
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setActivePlatform('All')}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                activePlatform === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10'
              }`}
            >
              All
            </button>
            {platforms.map(p => (
              <button
                key={p}
                onClick={() => setActivePlatform(p)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black whitespace-nowrap transition-all ${
                  activePlatform === p
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={scrollToTop}
            className="ml-auto shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600 active:scale-95 transition-all"
          >
            <ChevronUp size={12} /> Top
          </button>
        </div>
      </div>

      {/* ══ SEARCH + PLATFORM FILTERS ═════════════════════════════════════ */}
      <div className="mt-4 sm:mt-6 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <div className="flex-1 relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
              size={17}
            />
            <input
              type="text"
              placeholder="Search packages (followers, views, 5K)..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3 sm:py-3.5 pl-11 sm:pl-12 pr-4 font-semibold text-[13px] sm:text-sm focus:border-blue-500 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActivePlatform('All')}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wider border transition-all shrink-0 ${
                activePlatform === 'All'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/25'
                  : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-blue-400'
              }`}
            >
              All
              <span className={`text-[10px] ${activePlatform === 'All' ? 'text-white/70' : 'text-slate-400'}`}>
                {totalPackages}
              </span>
            </button>
            {platforms.map(p => {
              const count = categories
                .filter(c => platformLabel(c.platform) === p)
                .reduce((n, c) => n + c.packages.length, 0);
              const isActiveP = activePlatform === p;
              return (
                <button
                  key={p}
                  onClick={() => setActivePlatform(p)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider border transition-all shrink-0 ${
                    isActiveP
                      ? 'bg-slate-900 dark:bg-cyan-500 border-slate-900 dark:border-cyan-500 text-white dark:text-slate-900 shadow-lg'
                      : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:border-slate-400'
                  }`}
                >
                  <PlatformGlyph platform={p} size={14} />
                  {p}
                  <span className={`text-[10px] ${isActiveP ? 'opacity-70' : 'text-slate-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
            {visibleCategories.reduce((n, c) => n + c.packages.length, 0)} packages · {visibleCategories.length} categories
            {source !== 'live' && !loading && (
              <span className="ml-2 text-amber-500 normal-case tracking-normal font-bold">
                (saved price list{lastUpdated ? ` · updated ${lastUpdated.toLocaleString()}` : ''})
              </span>
            )}
            {source === 'live' && lastUpdated && (
              <span className="ml-2 text-emerald-500 normal-case tracking-normal font-bold">
                (live · {lastUpdated.toLocaleTimeString()})
              </span>
            )}
          </p>
          <div className="flex items-center gap-3">
            {(searchTerm || activePlatform !== 'All') && (
              <button
                onClick={() => { setSearchTerm(''); setActivePlatform('All'); }}
                className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400 hover:underline"
              >
                Clear filters
              </button>
            )}
            {isMobile && !filtering && !loading && visibleCategories.length > 1 && (
              <button
                onClick={allOpen ? collapseAll : expandAll}
                className="flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
              >
                {allOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {allOpen ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══ PACKAGE SECTIONS ══════════════════════════════════════════════ */}
      <div className="mt-3.5 sm:mt-5 space-y-3 sm:space-y-5">
        {loading ? (
          <Skeleton />
        ) : pagePaused ? (
          <div className="py-16 text-center bg-white dark:bg-white/[0.04] rounded-[2.5rem] border border-amber-300/40 dark:border-amber-400/20">
            <div className="w-16 h-16 mx-auto bg-amber-400/10 rounded-2xl flex items-center justify-center mb-4">
              <SriLankaFlag size={30} rounded="rounded-md" />
            </div>
            <p className="text-sm font-black text-slate-700 dark:text-white uppercase tracking-widest">
              Package list temporarily paused
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
              අපි දැන් SL packages ටික update කරනවා. Latest prices & packages WhatsApp එකෙන් අහන්න.
            </p>
            <button
              onClick={handleGeneralChat}
              className="mt-5 inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white font-black text-xs uppercase tracking-[0.15em] shadow-lg shadow-emerald-600/25 hover:brightness-110 active:scale-95 transition-all"
            >
              <WhatsAppIcon size={16} /> Ask on WhatsApp
            </button>
          </div>
        ) : visibleCategories.length === 0 ? (
          <div className="py-20 text-center bg-white dark:bg-white/[0.04] rounded-[2.5rem] border border-slate-200 dark:border-white/10">
            <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-800/50 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
              <Search size={24} />
            </div>
            <p className="text-sm font-black text-slate-500 dark:text-slate-300 uppercase tracking-widest">
              No packages found
            </p>
            <p className="text-xs text-slate-500 mt-2">Try a different keyword or platform.</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => { setSearchTerm(''); setActivePlatform('All'); }}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                Clear filters
              </button>
              <button
                onClick={handleGeneralChat}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-2"
              >
                <WhatsAppIcon size={13} /> Ask on WhatsApp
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
                className="bg-white dark:bg-[#0f172a]/40 rounded-[1.75rem] sm:rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300"
              >
                {/* category header — tappable accordion on mobile */}
                <button
                  type="button"
                  onClick={() => toggleCategory(category.slug, ci)}
                  aria-expanded={open}
                  aria-controls={`sl-cat-body-${category.slug}`}
                  className={`relative block w-full text-left overflow-hidden bg-gradient-to-r ${accent.gradient} px-3.5 sm:px-7 py-3 sm:py-5 ${
                    collapsible ? 'cursor-pointer active:brightness-95' : 'cursor-default'
                  } transition-[filter]`}
                >
                  <div className={`absolute -top-16 -right-10 w-52 h-52 rounded-full ${accent.glow} blur-2xl`} />
                  <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px] opacity-10" />
                  <div className="relative z-10 flex items-center gap-2.5 sm:gap-4">
                    <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/20 border border-white/25 backdrop-blur-sm flex items-center justify-center text-white shrink-0 shadow-lg">
                      <span className="sm:hidden flex"><PlatformGlyph platform={category.platform} size={17} /></span>
                      <span className="hidden sm:flex"><PlatformGlyph platform={category.platform} size={22} /></span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <h2 className="text-[13px] sm:text-xl font-black uppercase tracking-tight text-white leading-tight">
                          {category.title}
                        </h2>
                        {category.emoji && <span className="text-sm sm:text-lg leading-none">{category.emoji}</span>}
                        <SriLankaFlag size={13} rounded="rounded-[3px]" className="hidden sm:inline-block" />
                      </div>
                      {category.tagline && (
                        <p className="text-[10px] sm:text-xs font-semibold text-white/80 mt-0.5 sm:mt-1 truncate sm:whitespace-normal">
                          {category.tagline}
                        </p>
                      )}
                    </div>

                    <span className="hidden sm:inline-block px-3 py-1.5 rounded-xl bg-white/20 border border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-white backdrop-blur-sm shrink-0">
                      {category.packages.length} Packages
                    </span>
                    <span className="sm:hidden flex items-center justify-center min-w-[26px] h-6 px-1.5 rounded-lg bg-white/20 border border-white/25 text-[10px] font-black text-white backdrop-blur-sm shrink-0">
                      {category.packages.length}
                    </span>

                    {collapsible && (
                      <span className="sm:hidden w-7 h-7 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0">
                        <ChevronDown
                          size={15}
                          strokeWidth={3}
                          className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
                        />
                      </span>
                    )}
                  </div>
                </button>

                {/* collapsible body */}
                {open && (
                  <div id={`sl-cat-body-${category.slug}`} className="animate-slide-up">
                    {/* category note */}
                    {category.note && (
                      <div className="px-3.5 sm:px-7 pt-3 sm:pt-4">
                        <div className="flex items-start gap-2 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 px-3 sm:px-4 py-2.5 sm:py-3">
                          <Star size={13} className={`${accent.text} shrink-0 mt-0.5`} />
                          <p className="text-[10.5px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                            {category.note}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* package grid */}
                    <div className="p-3 sm:p-5 md:p-7">
                      <div className="grid gap-3 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {category.packages.map((pkg, i) => (
                          <PackageCard key={pkg.id ?? `${category.slug}-${i}`} category={category} pkg={pkg} accent={accent} index={i + ci} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* ══ PAYMENT / SUPPORT FOOTER CARD ═════════════════════════════════ */}
      <div className="mt-5 sm:mt-8 grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className="bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-[1.5rem] sm:rounded-[2rem] p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-3 sm:mb-4">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet size={18} />
            </div>
            <h3 className="text-[13px] sm:text-sm font-black uppercase tracking-wide text-slate-900 dark:text-white">
              Payments & Delivery
            </h3>
          </div>
          <ul className="space-y-2 sm:space-y-2.5">
            {[
              'Bank transfer, eZ Cash / FriMi — details sent on WhatsApp',
              'Orders are confirmed manually, no wallet balance needed',
              'Delivery starts within 1–24 hours after payment',
              'Need a custom quantity? Ask us — we build custom packages',
            ].map((t, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Check size={10} strokeWidth={4} />
                </span>
                <span className="text-[10.5px] sm:text-[11px] md:text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] border border-emerald-500/20 bg-gradient-to-br from-emerald-600 to-[#0b6b4f] p-4 sm:p-6 shadow-xl shadow-emerald-900/20">
          <div className="absolute -bottom-16 -right-10 w-52 h-52 rounded-full bg-white/10 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center text-white shrink-0">
                <WhatsAppIcon size={20} />
              </div>
              <div>
                <h3 className="text-[13px] sm:text-sm font-black uppercase tracking-wide text-white">Order on WhatsApp</h3>
                <p className="text-[11px] font-bold text-emerald-100/80">
                  {settings.whatsapp_label || displayWhatsAppNumber(settings.whatsapp_number)}
                </p>
              </div>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-emerald-50/90 leading-relaxed">
              Tap BUY on any package and WhatsApp opens with the package name, price and your details
              already typed. Send your page / profile link and we'll take it from there.
            </p>
            <button
              onClick={handleGeneralChat}
              className="mt-3 sm:mt-4 w-full flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white text-emerald-700 font-black text-[11px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.15em] hover:bg-emerald-50 active:scale-[0.98] transition-all shadow-lg"
            >
              <WhatsAppIcon size={16} />
              Message us now
            </button>
          </div>
        </div>
      </div>

      {/* ══ SCROLL TO TOP (desktop) ═══════════════════════════════════════ */}
      {showStickyBar && (
        <button
          onClick={scrollToTop}
          className="hidden md:flex fixed bottom-8 right-8 w-12 h-12 bg-white dark:bg-slate-900 rounded-full items-center justify-center text-emerald-600 shadow-2xl border border-slate-200 dark:border-white/10 z-30 active:scale-90 transition-transform hover:bg-emerald-600 hover:text-white"
        >
          <ChevronUp size={22} />
        </button>
      )}
    </div>
  );
}
