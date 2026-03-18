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
const SERVICES_WORKER = import.meta.env.VITE_SERVICES_WORKER_URL
                     || 'https://smm-services-cache.sitewasd2026.workers.dev';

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
  const [defaultLoading, setDefaultLoading]   = useState(false);
  const [premiumLoading, setPremiumLoading]   = useState(false);
  const [defaultError, setDefaultError]       = useState('');
  const [premiumError, setPremiumError]       = useState('');

  const [searchTerm, setSearchTerm]           = useState('');
  const [activeCategory, setActiveCategory]   = useState('All');
  const [visibleCount, setVisibleCount]       = useState(25);
  const [showHeader, setShowHeader]           = useState(true);
  const [lastScrollY, setLastScrollY]         = useState(0);

  // Category dropdown state
  const [catOpen, setCatOpen]                 = useState(false);
  const [catSearch, setCatSearch]             = useState('');
  const [openPlatforms, setOpenPlatforms]     = useState<Record<string, boolean>>({});
  const catDropdownRef = useRef<HTMLDivElement>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 40;

  const services  = activeProvider === 'default' ? defaultServices : premiumServices;
  const loading   = activeProvider === 'default' ? defaultLoading  : premiumLoading;
  const error     = activeProvider === 'default' ? defaultError    : premiumError;
  const isPremium = activeProvider === 'premium';
  const p = PROVIDERS.find(x => x.key === activeProvider)!;

  // ── Load ──────────────────────────────────────────────────────────────────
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

  // ✅ FIX 3: When provider switches, reset category so no cross-mixing
  const handleProviderSwitch = (key: ProviderKey) => {
    if (key === activeProvider) return;
    setActiveProvider(key);
    setSearchTerm('');
    setActiveCategory('All');   // ← reset category on every provider switch
    setVisibleCount(25);
    setCatSearch('');
    setCatOpen(false);
    setOpenPlatforms({});       // ← collapse all platform groups
  };

  // ── Scroll ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowHeader(!(y > lastScrollY && y > 80));
      setLastScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lastScrollY]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!catOpen) return;
    const handler = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node))
        setCatOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [catOpen]);

  // ── Category data — built only from CURRENT provider's services ───────────
  // ✅ FIX 3: allCategories now depends on `services` (which is already provider-aware)
  const allCategories = useMemo(() =>
    Array.from(new Set(services.map(s => String(s.category)))).sort(),
    [services]   // services = defaultServices or premiumServices based on activeProvider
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
    const knownOrder = PLATFORMS.map(p => p.name);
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

  // ── Filtered services ─────────────────────────────────────────────────────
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

  // ── Handlers ──────────────────────────────────────────────────────────────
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
        }
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleWhatsAppBoost = () => { navigate('/wa-boost'); window.scrollTo({ top: 0, behavior: 'smooth' }); };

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

  // ── Category dropdown ─────────────────────────────────────────────────────
  // ✅ FIX 2: On mobile, renders as a full-screen bottom sheet overlay
  const CategoryDropdownContent = () => (
    <>
      {/* Dropdown header */}
      <div className="p-3 border-b border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03]">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search platforms & categories..."
            value={catSearch}
            onChange={e => setCatSearch(e.target.value)}
            className="w-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl py-2 pl-8 pr-3 text-sm font-medium focus:border-blue-500 outline-none transition-all"
            autoFocus
          />
        </div>
      </div>

      {/* All option */}
      <div className="px-2 pt-2 pb-1">
        <button
          onClick={() => { setActiveCategory('All'); setVisibleCount(25); setCatOpen(false); }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-bold transition-all ${
            activeCategory === 'All'
              ? `${p.activeCat} shadow-sm`
              : `text-slate-600 dark:text-slate-300 ${p.hoverCat}`
          }`}
        >
          <span className="flex items-center gap-2"><Tag size={13} />All Services</span>
          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${activeCategory === 'All' ? 'bg-white/25' : 'bg-slate-100 dark:bg-white/10 text-slate-400'}`}>
            {services.length}
          </span>
        </button>
      </div>

      {/* Platform groups */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
        {Object.keys(platformGroups).length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-6">No categories found</p>
        ) : Object.entries(platformGroups).map(([platform, cats]) => {
          const isOpen = openPlatforms[platform] ?? false;
          const hasActive = cats.includes(activeCategory);
          const platformCount = cats.reduce((n, c) => n + services.filter(s => s.category === c).length, 0);
          return (
            <div key={platform}>
              <button
                onClick={() => togglePlatform(platform)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  hasActive
                    ? isPremium ? 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20' : 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ChevronRight size={12} className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                  {platform}
                </div>
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${hasActive ? (isPremium ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-600' : 'bg-blue-100 dark:bg-blue-900/40 text-blue-600') : 'bg-slate-100 dark:bg-white/10 text-slate-400'}`}>
                  {platformCount}
                </span>
              </button>

              {isOpen && (
                <div className="ml-3 mt-0.5 space-y-0.5 border-l-2 border-slate-100 dark:border-white/10 pl-2">
                  {cats.map(cat => {
                    const count = services.filter(s => s.category === cat).length;
                    const isActive = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => selectCategory(cat)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                          isActive
                            ? `${p.activeCat} font-bold shadow-sm`
                            : `text-slate-600 dark:text-slate-300 ${p.hoverCat}`
                        }`}
                      >
                        <span className="text-left leading-tight">{cat}</span>
                        <span className={`text-[10px] font-black ml-2 shrink-0 px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/25' : 'bg-slate-100 dark:bg-white/10 text-slate-400'}`}>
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
    </>
  );

  // ✅ FIX 2: Mobile = full-screen bottom sheet, Desktop = dropdown popover
  const CategoryDropdown = () => (
    <div ref={catDropdownRef} className="relative">
      <button
        onClick={() => setCatOpen(!catOpen)}
        className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl border font-bold text-sm transition-all shadow-sm hover:shadow-md active:scale-95 h-[52px] ${
          activeCategory !== 'All'
            ? isPremium ? 'bg-violet-600 text-white border-violet-600' : 'bg-blue-600 text-white border-blue-600'
            : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-blue-400'
        }`}
      >
        <Tag size={15} />
        <span className="hidden sm:inline">{activeCategory === 'All' ? 'Categories' : activeCategory.length > 18 ? activeCategory.slice(0, 18) + '…' : activeCategory}</span>
        <span className="sm:hidden">Categories</span>
        <ChevronDown size={14} className={`transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* ── DESKTOP dropdown popover ── */}
      {catOpen && (
        <div className="hidden sm:flex absolute top-full right-0 mt-2 w-80 max-h-[70vh] bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-50 flex-col overflow-hidden">
          <CategoryDropdownContent />
        </div>
      )}

      {/* ── MOBILE full-screen bottom sheet ── */}
      {catOpen && (
        <div className="sm:hidden fixed inset-0 z-[200] flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setCatOpen(false)}
          />
          {/* Sheet */}
          <div className="relative bg-white dark:bg-[#0f172a] rounded-t-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            {/* Sheet handle + header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <Tag size={16} className={isPremium ? 'text-violet-500' : 'text-blue-500'} />
                <span className="font-black text-slate-900 dark:text-white text-base">
                  {isPremium ? 'Premium' : 'Default'} Categories
                </span>
              </div>
              <button
                onClick={() => setCatOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-500"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex flex-col flex-1 overflow-hidden">
              <CategoryDropdownContent />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ── Service row / card shared ─────────────────────────────────────────────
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

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      <div ref={topRef} className="absolute top-0 left-0 w-0 h-0" />

      {/* ── Main Header ──────────────────────────────────────────────────── */}
      <div className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'}`}>
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">Services Section</h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2 flex-wrap">
                <Activity size={10} className={`${isPremium ? 'text-violet-500' : 'text-blue-500'} animate-pulse`} />
                {filteredServices.length} Active Services
                {activeCategory !== 'All' && (
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${isPremium ? 'bg-violet-500/10 text-violet-600 border-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>{activeCategory}</span>
                )}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button onClick={() => navigate('/dashboard/favourites')}
                className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl text-rose-500 font-bold text-sm hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-all active:scale-95">
                <Heart size={15} className="fill-rose-500" />
                <span>Favourites</span>
                {favCount > 0 && (
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-rose-500 text-white text-[9px] font-black">{favCount}</span>
                )}
              </button>
              <button onClick={reloadCurrent} disabled={loading}
                className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span className="text-xs font-black uppercase tracking-widest">Refresh</span>
              </button>
            </div>
          </div>

          {/* Provider tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {PROVIDERS.map(prov => { const Icon = prov.icon; return (
              <button key={prov.key} onClick={() => handleProviderSwitch(prov.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl border font-black text-sm transition-all duration-200 active:scale-95 ${activeProvider === prov.key ? prov.activeClass : prov.inactiveClass}`}>
                <Icon size={15} /><span>{prov.label}</span>
                {activeProvider === prov.key && <span className="w-1.5 h-1.5 rounded-full bg-white/70 ml-0.5" />}
              </button>
            ); })}
            {isPremium && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20">
                <Star size={11} className="text-violet-400 fill-violet-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-violet-400">Non-drop · Guaranteed</span>
              </div>
            )}
          </div>

          {/* Search + Categories + WA Boost */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
              <input type="text" placeholder="Search by service name or ID..."
                value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                className={`w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm ${p.focusBorder} outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400`} />
            </div>
            <div className="flex gap-3">
              <CategoryDropdown />
              <button onClick={handleWhatsAppBoost}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-xl transition-all active:scale-95 whitespace-nowrap h-[52px]">
                <MessageCircle size={18} /><span>WhatsApp Boost</span>
              </button>
            </div>
          </div>

          {/* Active category clear pill */}
          {activeCategory !== 'All' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Filtered by:</span>
              <button onClick={() => { setActiveCategory('All'); setVisibleCount(25); }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${isPremium ? 'bg-violet-500/10 text-violet-600 border-violet-500/20 hover:bg-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20'}`}>
                {activeCategory} <X size={11} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Sticky Mini Header ────────────────────────────────────────────── */}
      {!showHeader && (
        <div className="sticky top-0 z-30 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto space-y-2">
            <div className="flex gap-1.5 items-center flex-wrap">
              {PROVIDERS.map(prov => { const Icon = prov.icon; return (
                <button key={prov.key} onClick={() => handleProviderSwitch(prov.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-widest transition-all ${activeProvider === prov.key ? prov.activeClass : prov.inactiveClass}`}>
                  <Icon size={11} />{prov.label}
                </button>
              ); })}
              {activeCategory !== 'All' && (
                <button onClick={() => { setActiveCategory('All'); setVisibleCount(25); }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-slate-100 dark:bg-white/10 text-slate-500 border border-slate-200 dark:border-white/10 ml-1">
                  {activeCategory} <X size={10} />
                </button>
              )}
              <button onClick={() => navigate('/dashboard/favourites')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 text-rose-500 text-xs font-black transition-all ml-auto">
                <Heart size={11} className="fill-rose-500" />
                {favCount > 0 && <span>{favCount}</span>}
              </button>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input type="text" placeholder="Search services..." value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all" />
              </div>
              <CategoryDropdown />
              <button onClick={handleWhatsAppBoost}
                className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all whitespace-nowrap">
                <MessageCircle size={14} /><span className="hidden sm:inline">WA Boost</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Services Grid ──────────────────────────────────────────────────── */}
      <div className="mt-3 pt-1">
        {/* Desktop table */}
        <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-24">ID</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Service Details</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-40">Rate / 1k</th>
                {/* ✅ FIX 1: wider column + nowrap to keep min–max on one line */}
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-56">Min – Max</th>
                <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr><td colSpan={5} className="py-24 text-center">
                  <Loader2 className={`mx-auto animate-spin mb-4 ${p.accentText}`} size={32} />
                  <p className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">{isPremium ? 'Loading Premium Services...' : 'Loading Services...'}</p>
                </td></tr>
              ) : visibleServices.length > 0 ? visibleServices.map((service: any) => (
                <tr key={service.service} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-all group cursor-default">
                  <td className={`px-8 py-5 font-black text-sm ${p.accentText}`}>#{service.service}</td>
                  <td className="px-8 py-5">
                    <div className="flex gap-1.5 mb-2 flex-wrap">
                      {isPremium && <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-black px-2 py-0.5 rounded-md">PREMIUM</span>}
                      {getStatusBadges(service.name).map((b, idx) => (
                        <span key={idx} className={`${b.color} border text-[10px] font-black px-2 py-0.5 rounded-md`}>{b.text}</span>
                      ))}
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug group-hover:text-blue-500 transition-colors">{service.name}</p>
                    <p className="text-xs font-medium text-slate-400 mt-1.5 flex items-center gap-1.5"><Globe size={11} /> {service.category}</p>
                  </td>
                  <td className="px-8 py-5">
                    <div className={`font-black text-base ${p.accentText}`}>{getDisplayRate(activeProvider, service.rate)}</div>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">per 1,000</p>
                  </td>
                  {/* ✅ FIX 1: whitespace-nowrap on the pill spans + flex-nowrap */}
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
                      <button onClick={() => handleAddToOrder(service)} className={`text-white p-2.5 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg ${p.accentBtn}`}>
                        <PlusCircle size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="py-20 text-center">
                  <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
                  {searchTerm && <button onClick={() => setSearchTerm('')} className="mt-3 text-xs font-bold text-blue-500 hover:underline">Clear search</button>}
                </td></tr>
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
          ) : visibleServices.length > 0 ? visibleServices.map((service: any) => (
            <div key={service.service} className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
              <div className="flex justify-between items-start gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${isPremium ? 'text-violet-600 bg-violet-500/10 border-violet-500/20' : 'text-blue-600 bg-blue-500/10 border-blue-500/20'}`}>#{service.service}</span>
                    {isPremium && <span className="bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-black px-2 py-0.5 rounded-md">PREMIUM</span>}
                    {getStatusBadges(service.name).map((b, idx) => (
                      <span key={idx} className={`${b.color} border text-[10px] font-black px-2 py-0.5 rounded-md`}>{b.text}</span>
                    ))}
                  </div>
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">{service.name}</h4>
                  <p className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1"><Globe size={10} /> {service.category}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <HeartButton service={service} />
                  <button onClick={() => handleAddToOrder(service)} className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${p.accentBtn}`}>
                    <PlusCircle size={20} />
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-white/5">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                  <p className={`text-base font-black tracking-tight ${p.accentText}`}>{getDisplayRate(activeProvider, service.rate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Min – Max</p>
                  {/* ✅ FIX 1: single line on mobile too */}
                  <p className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    {Number(service.min).toLocaleString()} – {Number(service.max).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )) : (
            <div className="py-16 text-center bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10">
              <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No services found</p>
              {searchTerm && <button onClick={() => setSearchTerm('')} className="mt-3 text-xs font-bold text-blue-500 hover:underline">Clear search</button>}
            </div>
          )}
        </div>
      </div>

      {/* Load more */}
      {!loading && filteredServices.length > visibleCount && (
        <div className="flex flex-col items-center gap-4 mt-10 mb-6">
          <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-500 ${isPremium ? 'bg-violet-600' : 'bg-blue-600'}`}
              style={{ width: `${(visibleCount / filteredServices.length) * 100}%` }} />
          </div>
          <p className="text-xs text-slate-400 font-medium">Showing {Math.min(visibleCount, filteredServices.length)} of {filteredServices.length}</p>
          <button onClick={handleLoadMore}
            className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-sm text-slate-900 dark:text-white hover:border-blue-500 hover:text-blue-500 transition-all shadow-xl active:scale-95">
            Load More Services <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}

      {/* Scroll to top */}
      <button onClick={scrollToTop}
        className="fixed bottom-24 right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-blue-600 shadow-2xl border border-slate-200 dark:border-white/10 z-30 md:hidden active:scale-90 transition-transform hover:bg-blue-600 hover:text-white">
        <ChevronUp size={24} />
      </button>

      {/* Error */}
      {error && !loading && (
        <div className="py-20 text-center">
          <div className="bg-red-500/10 text-red-500 p-8 rounded-[2rem] border border-red-500/20 max-w-sm mx-auto inline-block">
            <Zap size={24} className="mx-auto mb-3" />
            <p className="text-sm font-black uppercase tracking-widest">{error}</p>
            <button onClick={reloadCurrent} className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-black uppercase">Retry</button>
          </div>
        </div>
      )}
    </div>
  );
}
