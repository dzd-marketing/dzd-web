import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, Loader2, RefreshCw, PlusCircle, Globe, Activity, Zap,
  ArrowRight, ChevronUp, MessageCircle, Shield, Star, X, Heart,
  ChevronRight, ChevronDown, Tag
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFavourites } from './Usefavourites';
import type { ProviderKey } from './Usefavourites';

// ─── Worker URLs ──────────────────────────────────────────────────────────────
const SERVICES_WORKER =
  import.meta.env.VITE_SERVICES_WORKER_URL ||
  'https://smm-services-cache.sitewasd2026.workers.dev';

const fetchDefaultServices = async () => {
  const r = await fetch(`${SERVICES_WORKER}/api/services`);
  if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
  return r.json();
};
const fetchPremiumServices = async () => {
  const r = await fetch(`${SERVICES_WORKER}/api/premium-services`);
  if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
  return r.json();
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const parseServiceRate = (rate: any): number => {
  if (typeof rate === 'number') return rate;
  if (typeof rate === 'string') return parseFloat(rate.replace(/,/g, '')) || 0;
  return 0;
};

const getDisplayRate = (provider: ProviderKey, rate: any): string => {
  const r = parseServiceRate(rate);
  if (provider === 'premium') return `LKR ${r.toFixed(2)}`;
  return `LKR ${(r + r * 0.65).toFixed(2)}`;
};

const getStatusBadges = (name: string) => {
  const lower = name.toLowerCase();
  const badges: { text: string; color: string }[] = [];
  if (lower.includes('real') || lower.includes('hq'))
    badges.push({ text: 'HQ', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' });
  if (lower.includes('instant') || lower.includes('fast'))
    badges.push({ text: 'FAST', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' });
  if (lower.includes('non drop') || lower.includes('nondrop') || lower.includes('no drop'))
    badges.push({ text: 'NON DROP', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20' });
  if (lower.includes('guarantee') || lower.includes('guaranteed'))
    badges.push({ text: 'GUARANTEED', color: 'bg-violet-500/10 text-violet-600 border-violet-500/20' });
  if (lower.includes('new') || lower.includes('update'))
    badges.push({ text: 'NEW', color: 'bg-pink-500/10 text-pink-600 border-pink-500/20' });
  return badges.slice(0, 2);
};

// ── Platform detection ────────────────────────────────────────────────────────
const PLATFORMS = [
  { name: 'TikTok',      keywords: ['tiktok', 'tik tok'] },
  { name: 'Instagram',   keywords: ['instagram', 'ig reel', 'ig story', 'ig post'] },
  { name: 'YouTube',     keywords: ['youtube', 'yt '] },
  { name: 'Facebook',    keywords: ['facebook', 'fb '] },
  { name: 'Twitter / X', keywords: ['twitter', ' x post', 'tweet'] },
  { name: 'Telegram',    keywords: ['telegram'] },
  { name: 'Spotify',     keywords: ['spotify'] },
  { name: 'SoundCloud',  keywords: ['soundcloud'] },
  { name: 'LinkedIn',    keywords: ['linkedin'] },
  { name: 'Pinterest',   keywords: ['pinterest'] },
  { name: 'Snapchat',    keywords: ['snapchat'] },
  { name: 'Twitch',      keywords: ['twitch'] },
];

function detectPlatform(category: string): string {
  const lower = category.toLowerCase();
  for (const plat of PLATFORMS) {
    if (plat.keywords.some(k => lower.includes(k))) return plat.name;
  }
  return 'Other';
}

// ─── Platform SVG Icons ───────────────────────────────────────────────────────
const PlatformIcon = ({ platform, size = 18, className = '' }: { platform: string; size?: number; className?: string }) => {
  const icons: Record<string, React.ReactNode> = {
    'TikTok': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/>
      </svg>
    ),
    'Instagram': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
      </svg>
    ),
    'YouTube': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
      </svg>
    ),
    'Facebook': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
    'Twitter / X': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    ),
    'Telegram': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
      </svg>
    ),
    'Spotify': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
      </svg>
    ),
    'SoundCloud': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M1.175 12.225c-.015 0-.03.015-.03.03l-.015 1.5.015 1.485c0 .015.015.03.03.03.015 0 .03-.015.03-.03L1.22 13.74l-.015-1.485c0-.015-.015-.03-.03-.03zm.69-.33c-.015 0-.03.015-.03.045l-.015 1.815.015 1.8c0 .03.015.045.03.045.015 0 .03-.015.03-.045l.015-1.8-.015-1.815c0-.03-.015-.045-.03-.045zm.69-.195c-.015 0-.03.015-.03.045l-.015 2.01.015 1.995c0 .03.015.045.03.045.015 0 .03-.015.03-.045l.015-1.995-.015-2.01c0-.03-.015-.045-.03-.045zm.69-.21c-.015 0-.045.015-.045.045l-.015 2.22.015 2.205c0 .03.03.045.045.045.015 0 .045-.015.045-.045l.015-2.205-.015-2.22c0-.03-.03-.045-.045-.045zm.69-.27c-.03 0-.06.03-.06.06l-.015 2.49.015 2.46c0 .03.03.06.06.06.03 0 .06-.03.06-.06l.015-2.46-.015-2.49c0-.03-.03-.06-.06-.06zm11.58 1.305c-.18-2.1-1.965-3.735-4.11-3.735-.525 0-1.035.105-1.5.285-.165.06-.21.12-.21.195v7.245c0 .075.06.135.135.15h5.685c.63 0 1.14-.51 1.14-1.14v-.015c0-.015 0-.015-.015-.015-.15-1.53-.915-2.85-1.125-2.97z"/>
      </svg>
    ),
    'LinkedIn': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
      </svg>
    ),
    'Pinterest': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z"/>
      </svg>
    ),
    'Snapchat': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12.166.006C9.49-.028 6.93 1.17 5.265 3.26c-.956 1.203-1.44 2.67-1.57 4.147-.13 1.455-.046 2.92-.077 4.375-.03 1.02-.287 2.023-.79 2.907-.23.404-.517.776-.854 1.098-.174.164-.22.424-.112.637.115.225.356.353.6.322.614-.08 1.22-.241 1.8-.47.178-.07.37-.126.558-.1.198.027.375.128.53.25.474.37.83.892 1.17 1.388.46.664.89 1.35 1.38 1.993.494.646 1.07 1.244 1.767 1.66.696.414 1.506.634 2.32.633.815 0 1.626-.22 2.322-.633.697-.416 1.274-1.014 1.768-1.66.49-.643.92-1.33 1.38-1.993.34-.496.696-1.018 1.17-1.388.155-.122.332-.223.53-.25.188-.026.38.03.558.1.58.229 1.186.39 1.8.47.244.031.485-.097.6-.322.108-.213.062-.473-.112-.637-.337-.322-.623-.694-.854-1.098-.503-.884-.76-1.887-.79-2.907-.031-1.455.053-2.92-.077-4.375-.13-1.477-.614-2.944-1.57-4.147C15.27 1.17 12.71-.028 12.166.006z"/>
      </svg>
    ),
    'Twitch': (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/>
      </svg>
    ),
    'Other': (
      <Globe size={size} className={className} />
    ),
  };
  return <>{icons[platform] ?? icons['Other']}</>;
};

// ─── Platform icon color map ──────────────────────────────────────────────────
const PLATFORM_COLORS: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
  'TikTok':      { bg: 'bg-slate-900',    text: 'text-white',         darkBg: 'dark:bg-slate-700',      darkText: 'dark:text-white' },
  'Instagram':   { bg: 'bg-pink-500',     text: 'text-white',         darkBg: 'dark:bg-pink-600',       darkText: 'dark:text-white' },
  'YouTube':     { bg: 'bg-red-600',      text: 'text-white',         darkBg: 'dark:bg-red-700',        darkText: 'dark:text-white' },
  'Facebook':    { bg: 'bg-blue-600',     text: 'text-white',         darkBg: 'dark:bg-blue-700',       darkText: 'dark:text-white' },
  'Twitter / X': { bg: 'bg-slate-900',    text: 'text-white',         darkBg: 'dark:bg-slate-700',      darkText: 'dark:text-white' },
  'Telegram':    { bg: 'bg-sky-500',      text: 'text-white',         darkBg: 'dark:bg-sky-600',        darkText: 'dark:text-white' },
  'Spotify':     { bg: 'bg-green-500',    text: 'text-white',         darkBg: 'dark:bg-green-600',      darkText: 'dark:text-white' },
  'SoundCloud':  { bg: 'bg-orange-500',   text: 'text-white',         darkBg: 'dark:bg-orange-600',     darkText: 'dark:text-white' },
  'LinkedIn':    { bg: 'bg-blue-700',     text: 'text-white',         darkBg: 'dark:bg-blue-800',       darkText: 'dark:text-white' },
  'Pinterest':   { bg: 'bg-red-600',      text: 'text-white',         darkBg: 'dark:bg-red-700',        darkText: 'dark:text-white' },
  'Snapchat':    { bg: 'bg-yellow-400',   text: 'text-slate-900',     darkBg: 'dark:bg-yellow-500',     darkText: 'dark:text-slate-900' },
  'Twitch':      { bg: 'bg-purple-600',   text: 'text-white',         darkBg: 'dark:bg-purple-700',     darkText: 'dark:text-white' },
  'Other':       { bg: 'bg-slate-500',    text: 'text-white',         darkBg: 'dark:bg-slate-600',      darkText: 'dark:text-white' },
};

// ─── Provider config ──────────────────────────────────────────────────────────
const PROVIDERS = [
  {
    key: 'default' as ProviderKey,
    label: 'Default',
    icon: Globe,
    activeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 border-blue-600',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-blue-400 hover:text-blue-500',
    accentText: 'text-blue-600',
    accentBtn: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
    focusBorder: 'focus:border-blue-600',
    activeCat: 'bg-blue-600 text-white',
    hoverCat: 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 dark:hover:text-blue-300',
  },
  {
    key: 'premium' as ProviderKey,
    label: 'Premium',
    icon: Shield,
    activeClass: 'bg-violet-600 text-white shadow-lg shadow-violet-600/25 border-violet-600',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-violet-400 hover:text-violet-500',
    accentText: 'text-violet-600',
    accentBtn: 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20',
    focusBorder: 'focus:border-violet-600',
    activeCat: 'bg-violet-600 text-white',
    hoverCat: 'hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:text-violet-700 dark:hover:text-violet-300',
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function ServicesPageView({ scrollContainerRef }: any) {
  const navigate = useNavigate();
  const { isFavourite, toggleFavourite, count: favCount } = useFavourites();

  const [activeProvider, setActiveProvider] = useState<ProviderKey>('default');
  const [defaultServices, setDefaultServices] = useState<any[]>([]);
  const [premiumServices, setPremiumServices] = useState<any[]>([]);
  const [defaultLoading, setDefaultLoading] = useState(false);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [defaultError, setDefaultError]     = useState('');
  const [premiumError, setPremiumError]     = useState('');

  const [searchTerm, setSearchTerm]         = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [visibleCount, setVisibleCount]     = useState(25);
  const [showHeader, setShowHeader]         = useState(true);
  const [lastScrollY, setLastScrollY]       = useState(0);

  const [catOpen, setCatOpen]               = useState(false);
  const [catSearch, setCatSearch]           = useState('');
  const [openPlatforms, setOpenPlatforms]   = useState<Record<string, boolean>>({});
  const catDropdownRef = useRef<HTMLDivElement>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 40;

  const services  = activeProvider === 'default' ? defaultServices : premiumServices;
  const loading   = activeProvider === 'default' ? defaultLoading  : premiumLoading;
  const error     = activeProvider === 'default' ? defaultError    : premiumError;
  const isPremium = activeProvider === 'premium';
  const p = PROVIDERS.find(x => x.key === activeProvider)!;

  // ── Load ────────────────────────────────────────────────────────────────────
  const loadDefaultServices = async () => {
    setDefaultLoading(true); setDefaultError('');
    try { const d = await fetchDefaultServices(); setDefaultServices(Array.isArray(d) ? d : []); }
    catch { setDefaultError('Failed to load services.'); setDefaultServices([]); }
    finally { setDefaultLoading(false); }
  };
  const loadPremiumServices = async () => {
    setPremiumLoading(true); setPremiumError('');
    try { const d = await fetchPremiumServices(); setPremiumServices(Array.isArray(d) ? d : []); }
    catch { setPremiumError('Failed to load premium services.'); setPremiumServices([]); }
    finally { setPremiumLoading(false); }
  };
  const reloadCurrent = () => isPremium ? loadPremiumServices() : loadDefaultServices();

  useEffect(() => { loadDefaultServices(); }, []);
  useEffect(() => {
    if (activeProvider === 'premium' && premiumServices.length === 0 && !premiumLoading)
      loadPremiumServices();
  }, [activeProvider]);

  const handleProviderSwitch = (key: ProviderKey) => {
    if (key === activeProvider) return;
    setActiveProvider(key);
    setSearchTerm('');
    setActiveCategory('All');
    setVisibleCount(25);
    setCatSearch('');
    setCatOpen(false);
    setOpenPlatforms({});
  };

  // ── Scroll ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowHeader(!(y > lastScrollY && y > 80));
      setLastScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lastScrollY]);

  useEffect(() => {
    if (!catOpen) return;
    const handler = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node))
        setCatOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [catOpen]);

  // ── Category data ───────────────────────────────────────────────────────────
  const allCategories = useMemo(() =>
    Array.from(new Set(services.map(s => String(s.category)))).sort(),
    [services]
  );

  const platformGroups = useMemo(() => {
    const filtered = catSearch
      ? allCategories.filter(c => c.toLowerCase().includes(catSearch.toLowerCase()))
      : allCategories;
    const groups: Record<string, string[]> = {};
    filtered.forEach(cat => {
      const plat = detectPlatform(cat);
      if (!groups[plat]) groups[plat] = [];
      groups[plat].push(cat);
    });
    const knownOrder = PLATFORMS.map(pl => pl.name);
    const sorted: Record<string, string[]> = {};
    knownOrder.forEach(name => { if (groups[name]) sorted[name] = groups[name]; });
    if (groups['Other']) sorted['Other'] = groups['Other'];
    return sorted;
  }, [allCategories, catSearch]);

  const togglePlatform = (name: string) =>
    setOpenPlatforms(prev => ({ ...prev, [name]: !prev[name] }));

  useEffect(() => {
    if (activeCategory === 'All') return;
    const plat = detectPlatform(activeCategory);
    setOpenPlatforms(prev => ({ ...prev, [plat]: true }));
  }, [activeCategory]);

  // ── Filtered services ───────────────────────────────────────────────────────
  const filteredServices = useMemo(() =>
    services.filter(s => {
      const matchSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.service.toString().includes(searchTerm);
      const matchCat = activeCategory === 'All' || s.category === activeCategory;
      return matchSearch && matchCat;
    }),
    [services, searchTerm, activeCategory]
  );
  const visibleServices = useMemo(() => filteredServices.slice(0, visibleCount), [filteredServices, visibleCount]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleLoadMore = () => setVisibleCount(prev => prev + PAGE_SIZE);
  const scrollToTop = () => {
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setShowHeader(true); setLastScrollY(0);
  };
  const handleAddToOrder = (service: any) => {
    navigate('/dashboard/orders', {
      state: {
        provider: activeProvider,
        selectedService: {
          id: service.service.toString(), name: service.name,
          rate: service.rate, min: service.min, max: service.max,
        },
      },
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleWhatsAppBoost = () => {
    navigate('/wa-boost');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFav = (service: any, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavourite({
      serviceId: service.service.toString(),
      provider: activeProvider,
      name: service.name,
      rate: service.rate,
      min: service.min,
      max: service.max,
      category: service.category,
    });
  };

  const selectCategory = (cat: string) => {
    setActiveCategory(cat); setVisibleCount(25); setCatOpen(false);
  };

  // ── Heart button ─────────────────────────────────────────────────────────────
  const HeartButton = ({ service }: { service: any }) => {
    const fav = isFavourite(service.service.toString(), activeProvider);
    return (
      <button
        onClick={(e) => handleToggleFav(service, e)}
        title={fav ? 'Remove from favourites' : 'Add to favourites'}
        className={`p-2 rounded-xl transition-all active:scale-90 ${
          fav
            ? 'text-rose-500 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20'
            : 'text-slate-300 dark:text-slate-600 hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
        }`}
      >
        <Heart size={16} className={fav ? 'fill-rose-500' : ''} />
      </button>
    );
  };

  // ── Shared inner list (used by both desktop + mobile) ────────────────────────
  const CategoryList = () => (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>

      {/* ── Search bar ── */}
      <div style={{ padding: '0 12px 10px', flexShrink: 0 }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search platforms & categories..."
            value={catSearch}
            onChange={e => setCatSearch(e.target.value)}
            autoFocus
            style={{
              width: '100%', boxSizing: 'border-box',
              background: 'var(--cat-input-bg)',
              border: '1.5px solid var(--cat-border)',
              borderRadius: 12, padding: '9px 12px 9px 34px',
              fontSize: 13, fontWeight: 500, outline: 'none',
              color: 'var(--cat-text)',
              transition: 'border-color 0.15s',
            }}
            onFocus={e => (e.target.style.borderColor = isPremium ? '#7c3aed' : '#2563eb')}
            onBlur={e => (e.target.style.borderColor = 'var(--cat-border)')}
          />
        </div>
      </div>

      {/* ── All Services row ── */}
      <div style={{ padding: '0 12px 4px', flexShrink: 0 }}>
        <button
          onClick={() => { setActiveCategory('All'); setVisibleCount(25); setCatOpen(false); }}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 14px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: activeCategory === 'All' ? (isPremium ? '#7c3aed' : '#2563eb') : 'transparent',
            color: activeCategory === 'All' ? '#fff' : 'var(--cat-text)',
            fontWeight: 600, fontSize: 14, transition: 'background 0.15s',
          }}
          onMouseEnter={e => { if (activeCategory !== 'All') (e.currentTarget.style.background = 'var(--cat-hover)'); }}
          onMouseLeave={e => { if (activeCategory !== 'All') (e.currentTarget.style.background = 'transparent'); }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Tag size={15} />
            <span>All Services</span>
          </div>
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
            background: activeCategory === 'All' ? 'rgba(255,255,255,0.2)' : 'var(--cat-badge-bg)',
            color: activeCategory === 'All' ? '#fff' : 'var(--cat-badge-text)',
          }}>
            {services.length}
          </span>
        </button>
      </div>

      {/* ── Divider + label ── */}
      <div style={{ padding: '6px 16px 6px', flexShrink: 0, borderTop: '1px solid var(--cat-divider)', marginTop: 4 }}>
        <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--cat-muted)' }}>
          Platforms
        </span>
      </div>

      {/* ── Scrollable platform list ── */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '0 12px 20px' }}>
        {Object.keys(platformGroups).length === 0 ? (
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--cat-muted)', padding: '24px 0' }}>No categories found</p>
        ) : Object.entries(platformGroups).map(([platform, cats]) => {
          const isOpen = openPlatforms[platform] ?? false;
          const hasActive = (cats as string[]).includes(activeCategory);
          const platformCount = (cats as string[]).reduce(
            (n, c) => n + services.filter(s => s.category === c).length, 0
          );
          const colors = PLATFORM_COLORS[platform] ?? PLATFORM_COLORS['Other'];

          return (
            <div key={platform} style={{ marginBottom: 2 }}>
              {/* ── Platform row ── */}
              <button
                onClick={() => togglePlatform(platform)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '9px 10px', borderRadius: 10, border: 'none', cursor: 'pointer',
                  background: hasActive
                    ? (isPremium ? 'rgba(124,58,237,0.08)' : 'rgba(37,99,235,0.08)')
                    : 'transparent',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => { if (!hasActive) (e.currentTarget.style.background = 'var(--cat-hover)'); }}
                onMouseLeave={e => { if (!hasActive) (e.currentTarget.style.background = 'transparent'); }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Brand icon chip */}
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }} className={`${colors.bg} ${colors.darkBg}`}>
                    <PlatformIcon platform={platform} size={16} className={`${colors.text} ${colors.darkText}`} />
                  </div>
                  <span style={{
                    fontSize: 14, fontWeight: 600,
                    color: hasActive
                      ? (isPremium ? '#7c3aed' : '#2563eb')
                      : 'var(--cat-text)',
                  }}>
                    {platform}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                    background: hasActive
                      ? (isPremium ? 'rgba(124,58,237,0.12)' : 'rgba(37,99,235,0.12)')
                      : 'var(--cat-badge-bg)',
                    color: hasActive
                      ? (isPremium ? '#7c3aed' : '#2563eb')
                      : 'var(--cat-badge-text)',
                  }}>
                    {platformCount}
                  </span>
                  <ChevronRight
                    size={14}
                    style={{
                      transition: 'transform 0.2s',
                      transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                      color: hasActive ? (isPremium ? '#7c3aed' : '#2563eb') : 'var(--cat-muted)',
                      flexShrink: 0,
                    }}
                  />
                </div>
              </button>

              {/* ── Sub-category rows ── */}
              {isOpen && (
                <div style={{ marginLeft: 16, borderLeft: '2px solid var(--cat-divider)', paddingLeft: 8, marginTop: 2, marginBottom: 4 }}>
                  {(cats as string[]).map((cat: string) => {
                    const count = services.filter(s => s.category === cat).length;
                    const isActive = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => selectCategory(cat)}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '9px 12px', minHeight: 42, borderRadius: 8, border: 'none', cursor: 'pointer',
                          background: isActive ? (isPremium ? '#7c3aed' : '#2563eb') : 'transparent',
                          color: isActive ? '#fff' : 'var(--cat-text-secondary)',
                          fontWeight: isActive ? 600 : 500, fontSize: 13, textAlign: 'left',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={e => { if (!isActive) (e.currentTarget.style.background = 'var(--cat-hover)'); }}
                        onMouseLeave={e => { if (!isActive) (e.currentTarget.style.background = 'transparent'); }}
                      >
                        <span style={{ lineHeight: 1.4, paddingRight: 8 }}>{cat}</span>
                        <span style={{
                          fontSize: 11, fontWeight: 700, flexShrink: 0, padding: '2px 7px', borderRadius: 20,
                          background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--cat-badge-bg)',
                          color: isActive ? '#fff' : 'var(--cat-badge-text)',
                        }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── JS breakpoint — sm = 640px, same as Tailwind ─────────────────────────────
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  // ── CSS variables (injected once into <head>) ─────────────────────────────────
  useEffect(() => {
    const id = 'cat-panel-vars';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      .cat-panel {
        --cat-input-bg: #f1f5f9;
        --cat-border: #e2e8f0;
        --cat-text: #0f172a;
        --cat-text-secondary: #475569;
        --cat-hover: #f1f5f9;
        --cat-badge-bg: #e2e8f0;
        --cat-badge-text: #64748b;
        --cat-divider: #e2e8f0;
        --cat-muted: #94a3b8;
        --cat-bg: #ffffff;
      }
      .dark .cat-panel {
        --cat-input-bg: rgba(255,255,255,0.06);
        --cat-border: rgba(255,255,255,0.1);
        --cat-text: #f1f5f9;
        --cat-text-secondary: #cbd5e1;
        --cat-hover: rgba(255,255,255,0.06);
        --cat-badge-bg: rgba(255,255,255,0.1);
        --cat-badge-text: #94a3b8;
        --cat-divider: rgba(255,255,255,0.08);
        --cat-muted: #64748b;
        --cat-bg: #0f172a;
      }
    `;
    document.head.appendChild(style);
  }, []);

  // ── Category Dropdown wrapper ─────────────────────────────────────────────────
  const CategoryDropdown = () => (
    <div ref={catDropdownRef} style={{ position: 'relative' }}>

      {/* ── Trigger button ── */}
      <button
        onClick={() => setCatOpen(!catOpen)}
        className={`flex items-center gap-2 px-4 py-3 rounded-2xl border font-bold text-sm transition-all shadow-sm hover:shadow-md active:scale-95 h-[52px] ${
          activeCategory !== 'All'
            ? isPremium ? 'bg-violet-600 text-white border-violet-600' : 'bg-blue-600 text-white border-blue-600'
            : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400'
        }`}
      >
        {activeCategory !== 'All' ? (
          <div style={{ width: 20, height: 20, borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.2)', flexShrink: 0 }}>
            <PlatformIcon platform={detectPlatform(activeCategory)} size={13} className="text-white" />
          </div>
        ) : (
          <Tag size={15} />
        )}
        <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {activeCategory === 'All' ? 'Categories' : activeCategory}
        </span>
        <ChevronDown size={14} style={{ transition: 'transform 0.2s', transform: catOpen ? 'rotate(180deg)' : 'rotate(0deg)', flexShrink: 0 }} />
      </button>

      {/* ══ DESKTOP popover — only renders when NOT mobile ══ */}
      {catOpen && !isMobile && (
        <div
          className="cat-panel"
          style={{
            position: 'absolute', top: 'calc(100% + 8px)', right: 0,
            width: 300, height: 520,
            background: 'var(--cat-bg)',
            border: '1px solid var(--cat-border)',
            borderRadius: 16,
            boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            zIndex: 9999,
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 10px', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tag size={14} style={{ color: isPremium ? '#7c3aed' : '#2563eb' }} />
              <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--cat-text)' }}>
                {isPremium ? 'Premium' : 'Default'} Categories
              </span>
            </div>
            <button
              onClick={() => setCatOpen(false)}
              style={{ width: 26, height: 26, borderRadius: 6, background: 'var(--cat-hover)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cat-muted)' }}
            >
              <X size={13} />
            </button>
          </div>
          {/* Scrollable content */}
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <CategoryList />
          </div>
        </div>
      )}

      {/* ══ MOBILE bottom sheet — only renders when IS mobile ══ */}
      {catOpen && isMobile && (
        <div
          className="cat-panel"
          style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
        >
          {/* Backdrop */}
          <div
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
            onClick={() => setCatOpen(false)}
          />
          {/* Sheet */}
          <div style={{
            position: 'relative',
            height: '82vh',
            background: 'var(--cat-bg)',
            borderRadius: '24px 24px 0 0',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 -8px 40px rgba(0,0,0,0.2)',
          }}>
            {/* Drag handle */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px', flexShrink: 0 }}>
              <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--cat-divider)' }} />
            </div>
            {/* Sheet header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 20px 12px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: isPremium ? 'rgba(124,58,237,0.1)' : 'rgba(37,99,235,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Tag size={16} style={{ color: isPremium ? '#7c3aed' : '#2563eb' }} />
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--cat-text)', margin: 0, lineHeight: 1.2 }}>
                    {isPremium ? 'Premium' : 'Default'} Categories
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--cat-muted)', margin: 0 }}>
                    {services.length.toLocaleString()} total services
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCatOpen(false)}
                style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--cat-hover)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cat-muted)' }}
              >
                <X size={15} />
              </button>
            </div>
            {/* Divider */}
            <div style={{ height: 1, background: 'var(--cat-divider)', margin: '0 20px', flexShrink: 0 }} />
            {/* Scrollable content */}
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', paddingTop: 8 }}>
              <CategoryList />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      <div ref={topRef} className="absolute top-0 left-0 w-0 h-0" />

      {/* ── Main Header ────────────────────────────────────────────────────── */}
      <div className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${
        showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'
      }`}>
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                Services Section
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2 flex-wrap">
                <Activity size={10} className={`${isPremium ? 'text-violet-500' : 'text-blue-500'} animate-pulse`} />
                {filteredServices.length} Active Services
                {activeCategory !== 'All' && (
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                    isPremium
                      ? 'bg-violet-500/10 text-violet-600 border-violet-500/20'
                      : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                  }`}>
                    {activeCategory}
                  </span>
                )}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => navigate('/dashboard/favourites')}
                className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-500 font-bold text-sm hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-all active:scale-95"
              >
                <Heart size={15} className="fill-rose-500" />
                <span>Favourites</span>
                {favCount > 0 && (
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-rose-500 text-white text-[9px] font-black">
                    {favCount}
                  </span>
                )}
              </button>
              <button
                onClick={reloadCurrent}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span className="text-xs font-black uppercase tracking-widest">Refresh</span>
              </button>
            </div>
          </div>

          {/* Provider tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {PROVIDERS.map(prov => {
              const Icon = prov.icon;
              return (
                <button
                  key={prov.key}
                  onClick={() => handleProviderSwitch(prov.key)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl border font-black text-sm transition-all duration-200 active:scale-95 ${
                    activeProvider === prov.key ? prov.activeClass : prov.inactiveClass
                  }`}
                >
                  <Icon size={15} />
                  <span>{prov.label}</span>
                  {activeProvider === prov.key && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white/70 ml-0.5" />
                  )}
                </button>
              );
            })}
            {isPremium && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20">
                <Star size={11} className="text-violet-400 fill-violet-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">
                  Non-drop · Guaranteed
                </span>
              </div>
            )}
          </div>

          {/* Search + Categories + WA Boost */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
                size={18}
              />
              <input
                type="text"
                placeholder="Search by service name or ID..."
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                className={`w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm ${p.focusBorder} outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400`}
              />
            </div>
            <div className="flex gap-3">
              <CategoryDropdown />
              <button
                onClick={handleWhatsAppBoost}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-xl transition-all active:scale-95 whitespace-nowrap h-[52px]"
              >
                <MessageCircle size={18} />
                <span>WhatsApp Boost</span>
              </button>
            </div>
          </div>

          {/* Active category clear pill */}
          {activeCategory !== 'All' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Filtered by:</span>
              <button
                onClick={() => { setActiveCategory('All'); setVisibleCount(25); }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                  isPremium
                    ? 'bg-violet-500/10 text-violet-600 border-violet-500/20 hover:bg-violet-500/20'
                    : 'bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20'
                }`}
              >
                <PlatformIcon platform={detectPlatform(activeCategory)} size={11} />
                {activeCategory}
                <X size={11} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Sticky Mini Header ──────────────────────────────────────────────── */}
      {!showHeader && (
        <div className="sticky top-0 z-30 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto space-y-2">
            <div className="flex gap-1.5 items-center flex-wrap">
              {PROVIDERS.map(prov => {
                const Icon = prov.icon;
                return (
                  <button
                    key={prov.key}
                    onClick={() => handleProviderSwitch(prov.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-widest transition-all ${
                      activeProvider === prov.key ? prov.activeClass : prov.inactiveClass
                    }`}
                  >
                    <Icon size={11} />{prov.label}
                  </button>
                );
              })}
              {activeCategory !== 'All' && (
                <button
                  onClick={() => { setActiveCategory('All'); setVisibleCount(25); }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-slate-100 dark:bg-white/10 text-slate-500 border border-slate-200 dark:border-white/10 ml-1"
                >
                  <PlatformIcon platform={detectPlatform(activeCategory)} size={10} />
                  <span className="ml-1">{activeCategory}</span>
                  <X size={10} />
                </button>
              )}
              <button
                onClick={() => navigate('/dashboard/favourites')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 text-rose-500 text-xs font-black transition-all ml-auto"
              >
                <Heart size={11} className="fill-rose-500" />
                {favCount > 0 && <span>{favCount}</span>}
              </button>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Search services..."
                  value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all"
                />
              </div>
              <CategoryDropdown />
              <button
                onClick={handleWhatsAppBoost}
                className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all whitespace-nowrap"
              >
                <MessageCircle size={14} />
                <span className="hidden sm:inline">WA Boost</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Services Grid ───────────────────────────────────────────────────── */}
      <div className="mt-3 pt-1">
        {/* Desktop table */}
        <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-24">ID</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Service Details</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-40">Rate / 1k</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-56">Min – Max</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <Loader2 className={`mx-auto animate-spin mb-4 ${p.accentText}`} size={32} />
                    <p className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">
                      {isPremium ? 'Loading Premium Services...' : 'Loading Services...'}
                    </p>
                  </td>
                </tr>
              ) : visibleServices.length > 0 ? (
                visibleServices.map((service: any) => (
                  <tr
                    key={service.service}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-all group cursor-default"
                  >
                    <td className={`px-8 py-5 font-black text-sm ${p.accentText}`}>#{service.service}</td>
                    <td className="px-8 py-5">
                      <div className="flex gap-1.5 mb-2 flex-wrap">
                        {isPremium && (
                          <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-black px-2 py-0.5 rounded-md">
                            PREMIUM
                          </span>
                        )}
                        {getStatusBadges(service.name).map((b, idx) => (
                          <span key={idx} className={`${b.color} border text-[10px] font-black px-2 py-0.5 rounded-md`}>
                            {b.text}
                          </span>
                        ))}
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug group-hover:text-blue-500 transition-colors">
                        {service.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {/* Inline platform icon next to category */}
                        <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                          (PLATFORM_COLORS[detectPlatform(service.category)] ?? PLATFORM_COLORS['Other']).bg
                        }`}>
                          <PlatformIcon
                            platform={detectPlatform(service.category)}
                            size={10}
                            className="text-white"
                          />
                        </div>
                        <p className="text-xs font-medium text-slate-400">{service.category}</p>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className={`font-black text-base ${p.accentText}`}>
                        {getDisplayRate(activeProvider, service.rate)}
                      </div>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">per 1,000</p>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-1.5 flex-nowrap">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {Number(service.min).toLocaleString()}
                        </span>
                        <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {Number(service.max).toLocaleString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center justify-center gap-2">
                        <HeartButton service={service} />
                        <button
                          onClick={() => handleAddToOrder(service)}
                          className={`text-white p-2.5 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg ${p.accentBtn}`}
                        >
                          <PlusCircle size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
                    {searchTerm && (
                      <button onClick={() => setSearchTerm('')} className="mt-3 text-xs font-bold text-blue-500 hover:underline">
                        Clear search
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className={`mx-auto animate-spin ${p.accentText}`} size={28} />
              <p className="text-xs font-black uppercase text-slate-400 mt-3 tracking-widest">Loading...</p>
            </div>
          ) : visibleServices.length > 0 ? (
            visibleServices.map((service: any) => (
              <div
                key={service.service}
                className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm"
              >
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                        isPremium
                          ? 'text-violet-600 bg-violet-500/10 border-violet-500/20'
                          : 'text-blue-600 bg-blue-500/10 border-blue-500/20'
                      }`}>
                        #{service.service}
                      </span>
                      {isPremium && (
                        <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-black px-2 py-0.5 rounded-md">
                          PREMIUM
                        </span>
                      )}
                      {getStatusBadges(service.name).map((b, idx) => (
                        <span key={idx} className={`${b.color} border text-[10px] font-black px-2 py-0.5 rounded-md`}>
                          {b.text}
                        </span>
                      ))}
                    </div>
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">
                      {service.name}
                    </h4>
                    {/* Category with platform icon */}
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                        (PLATFORM_COLORS[detectPlatform(service.category)] ?? PLATFORM_COLORS['Other']).bg
                      }`}>
                        <PlatformIcon
                          platform={detectPlatform(service.category)}
                          size={10}
                          className="text-white"
                        />
                      </div>
                      <p className="text-xs text-slate-400 font-medium">{service.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <HeartButton service={service} />
                    <button
                      onClick={() => handleAddToOrder(service)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${p.accentBtn}`}
                    >
                      <PlusCircle size={20} />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-white/5">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                    <p className={`text-base font-black tracking-tight ${p.accentText}`}>
                      {getDisplayRate(activeProvider, service.rate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Min – Max</p>
                    <p className="text-xs font-bold text-slate-500 whitespace-nowrap">
                      {Number(service.min).toLocaleString()} – {Number(service.max).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="py-16 text-center bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10">
              <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="mt-3 text-xs font-bold text-blue-500 hover:underline">
                  Clear search
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Load more */}
      {!loading && filteredServices.length > visibleCount && (
        <div className="flex flex-col items-center gap-4 mt-10 mb-6">
          <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${isPremium ? 'bg-violet-600' : 'bg-blue-600'}`}
              style={{ width: `${(visibleCount / filteredServices.length) * 100}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Showing {Math.min(visibleCount, filteredServices.length)} of {filteredServices.length}
          </p>
          <button
            onClick={handleLoadMore}
            className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-sm text-slate-900 dark:text-white hover:border-blue-500 hover:text-blue-500 transition-all shadow-xl active:scale-95"
          >
            Load More Services
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}

      {/* Scroll to top */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-24 right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-blue-600 shadow-2xl border border-slate-200 dark:border-white/10 z-30 md:hidden active:scale-90 transition-transform hover:bg-blue-600 hover:text-white"
      >
        <ChevronUp size={24} />
      </button>

      {/* Error */}
      {error && !loading && (
        <div className="py-20 text-center">
          <div className="bg-red-500/10 text-red-500 p-8 rounded-[2rem] border border-red-500/20 max-w-sm mx-auto inline-block">
            <Zap size={24} className="mx-auto mb-3" />
            <p className="text-sm font-black uppercase tracking-widest">{error}</p>
            <button
              onClick={reloadCurrent}
              className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-black uppercase"
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
