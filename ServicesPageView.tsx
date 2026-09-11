import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, Loader2, RefreshCw, PlusCircle, Globe, Activity, Zap,
  ArrowRight, ChevronUp, MessageCircle, Shield, Star, X, Heart,
  ChevronRight, ChevronDown, Tag, AlertTriangle, ShoppingCart, Filter
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFavourites } from './Usefavourites';
import { SriLankaFlag } from './components/SriLankaFlag';

// ─── Worker URLs ──────────────────────────────────────────────────────────────
const SERVICES_WORKER =
  import.meta.env.VITE_SERVICES_WORKER_URL ||
  'https://smm-services-cache.sitewasd2026.workers.dev';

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

const getDisplayRate = (rate: any): string => {
  const r = parseServiceRate(rate);
  return `LKR ${r.toFixed(2)}`;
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
  if (lower.includes('hot') || lower.includes('popular'))
    badges.push({ text: 'HOT', color: 'bg-red-500/10 text-red-600 border-red-500/20' });
  if (lower.includes('recommended') || lower.includes('best'))
    badges.push({ text: 'RECOMMENDED', color: 'bg-violet-500/10 text-violet-600 border-violet-500/20' });
  return badges;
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
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 23.227 24 22.271V1.729C0 .774 23.2 0 22.222 0h.003z"/>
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
const PLATFORM_COLORS: Record<string, { bg: string; text: string }> = {
  'TikTok':      { bg: 'bg-slate-900',    text: 'text-white' },
  'Instagram':   { bg: 'bg-pink-500',     text: 'text-white' },
  'YouTube':     { bg: 'bg-red-600',      text: 'text-white' },
  'Facebook':    { bg: 'bg-blue-600',     text: 'text-white' },
  'Twitter / X': { bg: 'bg-slate-900',    text: 'text-white' },
  'Telegram':    { bg: 'bg-sky-500',      text: 'text-white' },
  'Spotify':     { bg: 'bg-green-500',    text: 'text-white' },
  'SoundCloud':  { bg: 'bg-orange-500',   text: 'text-white' },
  'LinkedIn':    { bg: 'bg-blue-700',     text: 'text-white' },
  'Pinterest':   { bg: 'bg-red-600',      text: 'text-white' },
  'Snapchat':    { bg: 'bg-yellow-400',   text: 'text-black' },
  'Twitch':      { bg: 'bg-purple-600',   text: 'text-white' },
  'Other':       { bg: 'bg-slate-500',    text: 'text-white' },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function ServicesPageView({ scrollContainerRef }: any) {
  const navigate = useNavigate();
  const { isFavourite, toggleFavourite, count: favCount } = useFavourites();

  const [premiumServices, setPremiumServices] = useState<any[]>([]);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [premiumError, setPremiumError]     = useState('');

  const [searchTerm, setSearchTerm]         = useState('');
  const [activePlatform, setActivePlatform] = useState('All');
  const [visibleCount, setVisibleCount]     = useState(25);
  const [showHeader, setShowHeader]         = useState(true);
  const [lastScrollY, setLastScrollY]       = useState(0);

  // Sort state
  const [sortBy, setSortBy] = useState<'newest' | 'price-low' | 'price-high'>('newest');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 40;

  const services  = premiumServices;
  const loading   = premiumLoading;
  const error     = premiumError;

  // ── Load ────────────────────────────────────────────────────────────────────
  const loadPremiumServices = async () => {
    setPremiumLoading(true); setPremiumError('');
    try { const d = await fetchPremiumServices(); setPremiumServices(Array.isArray(d) ? d : []); }
    catch { setPremiumError('Failed to load premium services.'); setPremiumServices([]); }
    finally { setPremiumLoading(false); }
  };
  const reloadCurrent = () => loadPremiumServices();

  useEffect(() => { loadPremiumServices(); }, []);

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

  // ── Close sort dropdown on outside click ──────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Platform data ───────────────────────────────────────────────────────────
  const allCategories = useMemo(() =>
    Array.from(new Set(services.map(s => String(s.category)))).sort(),
    [services]
  );

  const platformGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    allCategories.forEach(cat => {
      const plat = detectPlatform(cat);
      if (!groups[plat]) groups[plat] = [];
      groups[plat].push(cat);
    });
    const knownOrder = PLATFORMS.map(pl => pl.name);
    const sorted: Record<string, string[]> = {};
    knownOrder.forEach(name => { if (groups[name]) sorted[name] = groups[name]; });
    if (groups['Other']) sorted['Other'] = groups['Other'];
    return sorted;
  }, [allCategories]);

  // ── Platform counts ─────────────────────────────────────────────────────────
  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(platformGroups).forEach(platform => {
      counts[platform] = platformGroups[platform].reduce(
        (n, cat) => n + services.filter(s => s.category === cat).length,
        0
      );
    });
    return counts;
  }, [platformGroups, services]);

  // ── Filtered & Sorted services ──────────────────────────────────────────────
  const filteredServices = useMemo(() => {
    let result = services.filter(s => {
      const matchSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.service.toString().includes(searchTerm);
      const matchPlatform = activePlatform === 'All' || detectPlatform(s.category) === activePlatform;
      return matchSearch && matchPlatform;
    });

    // Apply sorting
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => parseServiceRate(a.rate) - parseServiceRate(b.rate));
        break;
      case 'price-high':
        result.sort((a, b) => parseServiceRate(b.rate) - parseServiceRate(a.rate));
        break;
      default: // 'newest' - sort by service ID descending (assuming higher ID = newer)
        result.sort((a, b) => b.service - a.service);
        break;
    }

    return result;
  }, [services, searchTerm, activePlatform, sortBy]);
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
        provider: 'premium',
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
  const handleSriLankaServices = () => {
    navigate('/dashboard/sl-services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFav = (service: any, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavourite({
      serviceId: service.service.toString(),
      provider: 'premium',
      name: service.name,
      rate: service.rate,
      min: service.min,
      max: service.max,
      category: service.category,
    });
  };

  const selectPlatform = (platform: string) => {
    setActivePlatform(platform); setVisibleCount(25);
  };

  const isTikTokService = (service: any) => {
    const cat = service.category?.toLowerCase() || '';
    const name = service.name?.toLowerCase() || '';
    return cat.includes('tiktok') || name.includes('tiktok') || name.includes('tik tok');
  };

  // ── Heart button ─────────────────────────────────────────────────────────────
  const HeartButton = ({ service }: { service: any }) => {
    const fav = isFavourite(service.service.toString(), 'premium');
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

  // ── TikTok Warning Component ──────────────────────────────────────────────
  const TikTokWarning = ({ service }: { service: any }) => {
    if (!isTikTokService(service)) return null;
    return (
      <div className="flex items-start gap-2 p-2 mt-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
        <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
            ⚠️ No Guarantee on TikTok Services
          </p>
          <p className="text-[9px] text-amber-600/70 dark:text-amber-400/70">
            TikTok services may experience drops even if labeled "Non Drop". We recommend ordering with caution.
          </p>
        </div>
      </div>
    );
  };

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
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  {filteredServices.length} ACTIVE SERVICES
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              </div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                Services Section
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
                Scale your social presence with premium, non-drop engagement solutions.
              </p>
            </div>
            <div className="flex items-center gap-3 mt-2 md:mt-0">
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

          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
                size={18}
              />
              <input
                type="text"
                placeholder="Search by service name or ID (e.g. 3600)..."
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm focus:border-violet-600 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
            <div className="flex items-center gap-2">
              {/* Custom Sort Dropdown */}
              <div className="relative" ref={sortDropdownRef}>
                <button
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="flex items-center gap-2 px-4 py-3.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-sm font-semibold hover:border-violet-500 transition-all min-w-[140px]"
                >
                  <span className="text-slate-600 dark:text-slate-300">
                    {sortBy === 'newest' && 'Sort by: Newest'}
                    {sortBy === 'price-low' && 'Price: Low to High'}
                    {sortBy === 'price-high' && 'Price: High to Low'}
                  </span>
                  <ChevronDown size={16} className="ml-auto text-slate-400" />
                </button>
                
                {isSortOpen && (
                  <div className="absolute top-full right-0 mt-1 w-full bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl z-50 overflow-hidden">
                    <button
                      onClick={() => { setSortBy('newest'); setIsSortOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/10 transition-colors ${
                        sortBy === 'newest' ? 'text-blue-600' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Sort by: Newest
                    </button>
                    <button
                      onClick={() => { setSortBy('price-low'); setIsSortOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/10 transition-colors ${
                        sortBy === 'price-low' ? 'text-blue-600' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Price: Low to High
                    </button>
                    <button
                      onClick={() => { setSortBy('price-high'); setIsSortOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/10 transition-colors ${
                        sortBy === 'price-high' ? 'text-blue-600' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Price: High to Low
                    </button>
                  </div>
                )}
              </div>
              <button className="p-3.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-500 hover:text-violet-600 transition-colors">
                <Filter size={18} />
              </button>
            </div>
          </div>

          {/* Platform Icons - Circular */}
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
                {services.length}
              </span>
            </button>

            {Object.keys(platformGroups).map(platform => {
              const colors = PLATFORM_COLORS[platform] ?? PLATFORM_COLORS['Other'];
              const count = platformCounts[platform] || 0;
              const isActive = activePlatform === platform;
              return (
                <button
                  key={platform}
                  onClick={() => selectPlatform(platform)}
                  className={`flex flex-col items-center gap-1.5 transition-all shrink-0 group ${
                    isActive ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30 scale-110'
                      : `${colors.bg} text-white group-hover:scale-110`
                  }`}>
                    <PlatformIcon platform={platform} size={20} className="text-white" />
                  </div>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${
                    isActive ? 'text-violet-600' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {platform}
                  </span>
                  <span className={`text-[10px] font-bold ${
                    isActive ? 'text-violet-600/70' : 'text-slate-400 dark:text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}

            {/* Sri Lankan Audience packages */}
            <button
              onClick={handleSriLankaServices}
              className="flex flex-col items-center gap-1.5 transition-all shrink-0 group"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#8d2029] via-[#ff5b00] to-[#ffb700] p-[3px] shadow-lg shadow-orange-600/25 group-hover:scale-110 transition-all">
                <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                  <SriLankaFlag size={28} rounded="rounded-full" ring={false} />
                </div>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                SL Audience
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Packages</span>
            </button>

            {/* WhatsApp Boost */}
            <button
              onClick={handleWhatsAppBoost}
              className="flex flex-col items-center gap-1.5 transition-all shrink-0 group opacity-70 hover:opacity-100"
            >
              <div className="w-12 h-12 rounded-full bg-green-600 text-white flex items-center justify-center shadow-lg shadow-green-600/20 group-hover:scale-110 transition-all">
                <MessageCircle size={20} />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-green-600">
                WhatsApp
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Boost</span>
            </button>
          </div>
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
            {Object.keys(platformGroups).map(platform => {
              const isActive = activePlatform === platform;
              return (
                <button
                  key={platform}
                  onClick={() => selectPlatform(platform)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all shrink-0 ${
                    isActive
                      ? 'bg-violet-600 text-white'
                      : 'bg-white dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {platform}
                </button>
              );
            })}
            <button
              onClick={handleSriLankaServices}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black bg-gradient-to-r from-[#8d2029] to-[#ff5b00] text-white shrink-0"
            >
              <SriLankaFlag size={13} rounded="rounded-[3px]" />
              SL Audience
            </button>
            <button
              onClick={handleWhatsAppBoost}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black bg-green-600 text-white shrink-0"
            >
              WhatsApp Boost
            </button>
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
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 w-20">ID</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Service Details</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 w-32">Rate / 1k</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 w-40">Min – Max</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <Loader2 className="mx-auto animate-spin text-violet-600 mb-4" size={32} />
                    <p className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">Loading Premium Services...</p>
                  </td>
                </tr>
              ) : visibleServices.length > 0 ? (
                visibleServices.map((service: any) => (
                  <tr
                    key={service.service}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-all group cursor-default"
                  >
                    <td className="px-6 py-5 font-bold text-sm text-violet-600">#{service.service}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          (PLATFORM_COLORS[detectPlatform(service.category)] ?? PLATFORM_COLORS['Other']).bg
                        }`}>
                          <PlatformIcon
                            platform={detectPlatform(service.category)}
                            size={14}
                            className="text-white"
                          />
                        </div>
                        <div>
                          <div className="flex gap-1.5 mb-1.5 flex-wrap">
                            <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[9px] font-black px-2 py-0.5 rounded-md">
                              PREMIUM
                            </span>
                            {getStatusBadges(service.name).map((b, idx) => (
                              <span key={idx} className={`${b.color} border text-[9px] font-black px-2 py-0.5 rounded-md`}>
                                {b.text}
                              </span>
                            ))}
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">
                            {service.name}
                          </p>
                          <p className="text-[10px] font-medium text-slate-400 mt-1">
                            Category: {service.category}
                          </p>
                          <TikTokWarning service={service} />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-black text-base text-violet-600">
                        {getDisplayRate(service.rate)}
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">per 1,000</p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-1.5 flex-nowrap">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {Number(service.min).toLocaleString()}
                        </span>
                        <span className="text-xs text-slate-400">—</span>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {Number(service.max).toLocaleString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-end gap-2">
                        <HeartButton service={service} />
                        <button
                          onClick={() => handleAddToOrder(service)}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition-all active:scale-95 shadow-md"
                        >
                          <ShoppingCart size={14} />
                          <span>Order</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <div className="text-center">
                      <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-800/50 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
                        <Search size={24} />
                      </div>
                      <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Try adjusting your search or filters
                      </p>
                      <button 
                        onClick={() => { setSearchTerm(''); setActivePlatform('All'); setVisibleCount(25); }}
                        className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors"
                      >
                        Clear Filters
                      </button>
                    </div>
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
              <Loader2 className="mx-auto animate-spin text-violet-600" size={28} />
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
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md border text-violet-600 bg-violet-500/10 border-violet-500/20">
                        #{service.service}
                      </span>
                      <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-black px-2 py-0.5 rounded-md">
                        PREMIUM
                      </span>
                      {getStatusBadges(service.name).map((b, idx) => (
                        <span key={idx} className={`${b.color} border text-[10px] font-black px-2 py-0.5 rounded-md`}>
                          {b.text}
                        </span>
                      ))}
                    </div>
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug break-words">
                      {service.name}
                    </h4>
                    <p className="text-[10px] font-medium text-slate-400 mt-1">
                      Category: {service.category}
                    </p>
                    <TikTokWarning service={service} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <HeartButton service={service} />
                    <button
                      onClick={() => handleAddToOrder(service)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition-all active:scale-95 shadow-md"
                    >
                      <ShoppingCart size={14} />
                      <span>Order</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-white/5">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                    <p className="text-base font-black tracking-tight text-violet-600">
                      {getDisplayRate(service.rate)}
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
              <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-800/50 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
                <Search size={24} />
              </div>
              <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
              <p className="text-xs text-slate-500 mt-2">Try adjusting your search or filters</p>
              <button 
                onClick={() => { setSearchTerm(''); setActivePlatform('All'); setVisibleCount(25); }}
                className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Load more */}
      {!loading && filteredServices.length > visibleCount && (
        <div className="flex flex-col items-center gap-4 mt-10 mb-6">
          <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-violet-600 transition-all duration-500" style={{ width: `${(visibleCount / filteredServices.length) * 100}%` }} />
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Showing {Math.min(visibleCount, filteredServices.length)} of {filteredServices.length}
          </p>
          <button
            onClick={handleLoadMore}
            className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-sm text-slate-900 dark:text-white hover:border-violet-500 hover:text-violet-500 transition-all shadow-xl active:scale-95"
          >
            Load More Services
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}

      {/* Scroll to top */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-24 right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-violet-600 shadow-2xl border border-slate-200 dark:border-white/10 z-30 md:hidden active:scale-90 transition-transform hover:bg-violet-600 hover:text-white"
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