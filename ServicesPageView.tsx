import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, 
  Loader2, 
  RefreshCw, 
  PlusCircle, 
  Globe, 
  Activity, 
  Zap, 
  ArrowRight,
  ChevronUp,
  MessageCircle,
  Shield,
  Star
} from 'lucide-react';
import { fetchSmmApi } from './DashboardPage';
import { useNavigate } from 'react-router-dom';

// ─── Provider fetch functions ─────────────────────────────────────────────────

const fetchDefaultServices = async () => {
  console.log('🌐 Fetching default services...');
  const response = await fetch('https://smm-services-cache.sitewasd2026.workers.dev/api/services');
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  return response.json();
};

const fetchPremiumServices = async () => {
  console.log('🌐 Fetching premium services from D1...');
  const response = await fetch('https://smm-services-cache.sitewasd2026.workers.dev/api/premium-services');
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  return response.json();
};

// ─── Price helpers ────────────────────────────────────────────────────────────

// Default provider: rate is raw USD/1000 → apply 65% profit and show LKR
const calculatePriceWithProfit = (serviceRate: number): number => {
  return serviceRate + serviceRate * 0.65;
};

const parseServiceRate = (rate: any): number => {
  if (typeof rate === 'number') return rate;
  if (typeof rate === 'string') return parseFloat(rate.replace(/,/g, ''));
  return 0;
};

// Premium provider: rate is already stored as LKR string with profit baked in
const parsePremiumRate = (rate: any): string => {
  if (typeof rate === 'number') return rate.toFixed(2);
  if (typeof rate === 'string') return parseFloat(rate.replace(/,/g, '')).toFixed(2);
  return '0.00';
};

// ─── Badge helper ─────────────────────────────────────────────────────────────

const getStatusBadges = (name: string) => {
  const lower = name.toLowerCase();
  const badges = [];
  if (lower.includes('real') || lower.includes('hq'))
    badges.push({ text: 'HQ', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' });
  if (lower.includes('instant') || lower.includes('fast'))
    badges.push({ text: 'FAST', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' });
  if (lower.includes('no refill') || lower.includes('drop'))
    badges.push({ text: 'STABLE', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' });
  if (lower.includes('new') || lower.includes('update'))
    badges.push({ text: 'NEW', color: 'bg-pink-500/10 text-pink-500 border-pink-500/20' });
  return badges.slice(0, 2);
};

// ─── Provider tab config ──────────────────────────────────────────────────────

const PROVIDERS = [
  {
    key: 'default',
    label: 'Default',
    icon: Globe,
    accent: 'blue',
    description: 'Standard services',
    activeClass: 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 border-blue-600',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-blue-400 hover:text-blue-500',
  },
  {
    key: 'premium',
    label: 'Premium',
    icon: Shield,
    accent: 'violet',
    description: 'Non-drop & guaranteed',
    activeClass: 'bg-violet-600 text-white shadow-lg shadow-violet-600/25 border-violet-600',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-violet-400 hover:text-violet-500',
  },
] as const;

type ProviderKey = 'default' | 'premium';

// ─── Component ────────────────────────────────────────────────────────────────

export default function ServicesPageView({ scrollContainerRef }: any) {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  // Provider tab state
  const [activeProvider, setActiveProvider] = useState<ProviderKey>('default');

  // Per-provider service + loading caches so switching tabs is instant
  const [defaultServices, setDefaultServices]   = useState<any[]>([]);
  const [premiumServices, setPremiumServices]   = useState<any[]>([]);
  const [defaultLoading, setDefaultLoading]     = useState(false);
  const [premiumLoading, setPremiumLoading]     = useState(false);
  const [defaultError, setDefaultError]         = useState('');
  const [premiumError, setPremiumError]         = useState('');

  const [categoriesOpen, setCategoriesOpen]     = useState(false);
  const [searchTerm, setSearchTerm]             = useState('');
  const [activeCategory, setActiveCategory]     = useState('All');
  const [visibleCount, setVisibleCount]         = useState(25);
  const [showHeader, setShowHeader]             = useState(true);
  const [lastScrollY, setLastScrollY]           = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  const PAGE_SIZE = 40;

  // ── Derived: active data ─────────────────────────────────────────────────
  const services = activeProvider === 'default' ? defaultServices : premiumServices;
  const loading  = activeProvider === 'default' ? defaultLoading  : premiumLoading;
  const error    = activeProvider === 'default' ? defaultError    : premiumError;
  const isPremium = activeProvider === 'premium';

  // ── Load functions ───────────────────────────────────────────────────────
  const loadDefaultServices = async () => {
    setDefaultLoading(true);
    setDefaultError('');
    try {
      const data = await fetchDefaultServices();
      setDefaultServices(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setDefaultError('Failed to load services. Please refresh.');
      setDefaultServices([]);
    } finally {
      setDefaultLoading(false);
    }
  };

  const loadPremiumServices = async () => {
    setPremiumLoading(true);
    setPremiumError('');
    try {
      const data = await fetchPremiumServices();
      setPremiumServices(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setPremiumError('Failed to load premium services. Please refresh.');
      setPremiumServices([]);
    } finally {
      setPremiumLoading(false);
    }
  };

  const reloadCurrent = () => {
    if (activeProvider === 'default') loadDefaultServices();
    else loadPremiumServices();
  };

  // ── On mount: load default; load premium lazily on first switch ──────────
  useEffect(() => {
    loadDefaultServices();
  }, []);

  useEffect(() => {
    // Load premium services the first time the tab is opened
    if (activeProvider === 'premium' && premiumServices.length === 0 && !premiumLoading) {
      loadPremiumServices();
    }
  }, [activeProvider]);

  // Reset search/category/scroll when switching provider
  const handleProviderSwitch = (key: ProviderKey) => {
    if (key === activeProvider) return;
    setActiveProvider(key);
    setSearchTerm('');
    setActiveCategory('All');
    setVisibleCount(25);
  };

  // ── Scroll hide/show header ──────────────────────────────────────────────
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setShowHeader(!(currentScrollY > lastScrollY && currentScrollY > 80));
      setLastScrollY(currentScrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // ── Close dropdown on outside click ─────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !(dropdownRef.current as any).contains(event.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Derived: categories & filtered list ─────────────────────────────────
  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(services.map(s => String(s.category))))];
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter(s => {
      const matchesSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.service.toString().includes(searchTerm);
      const matchesCategory = activeCategory === 'All' || s.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [services, searchTerm, activeCategory]);

  const visibleServices = useMemo(() => filteredServices.slice(0, visibleCount), [filteredServices, visibleCount]);

  const handleLoadMore = () => setVisibleCount(prev => prev + PAGE_SIZE);

  const scrollToTop = () => {
    if (scrollContainerRef?.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setShowHeader(true);
    setLastScrollY(0);
  };

  const handleAddToOrder = (service: any) => {
    navigate('/dashboard/orders', {
      state: {
        selectedService: {
          id: service.service.toString(),
          name: service.name,
          rate: service.rate,
          min: service.min,
          max: service.max,
        }
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWhatsAppBoost = () => {
    navigate('/wa-boost');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Rate display helper (depends on active provider) ─────────────────────
  const displayRate = (service: any): string => {
    if (isPremium) {
      // Rate already in LKR with profit — just parse and format
      return `LKR ${parsePremiumRate(service.rate)}`;
    } else {
      // Rate is raw USD/1000 — apply profit and show LKR
      return `LKR ${calculatePriceWithProfit(parseServiceRate(service.rate)).toFixed(2)}`;
    }
  };

  // ── Accent colours based on active provider ───────────────────────────────
  const accentFocus  = isPremium ? 'focus:border-violet-600' : 'focus:border-blue-600';
  const accentActive = isPremium ? 'bg-violet-600 border-violet-600' : 'bg-blue-600 border-blue-600';
  const accentBtn    = isPremium
    ? 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20'
    : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20';
  const accentText   = isPremium ? 'text-violet-600' : 'text-blue-600';

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      <div ref={topRef} className="absolute top-0 left-0 w-0 h-0" />

      {/* ── Main Header ──────────────────────────────────────────────────── */}
      <div
        className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${
          showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'
        }`}
      >
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          {/* Title row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                Services Section
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[9px] mt-1.5 flex items-center gap-2">
                <Activity size={10} className={`${isPremium ? 'text-violet-500' : 'text-blue-500'} animate-pulse`} />
                {filteredServices.length} Active Services
              </p>
            </div>
            <button
              onClick={reloadCurrent}
              disabled={loading}
              className="hidden md:flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="text-[9px] font-black uppercase tracking-widest">Refresh Services</span>
            </button>
          </div>

          {/* ── Provider toggle tabs ────────────────────────────────────── */}
          <div className="flex gap-2">
            {PROVIDERS.map(p => {
              const Icon = p.icon;
              const isActive = activeProvider === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => handleProviderSwitch(p.key)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl border font-black text-xs transition-all duration-200 active:scale-95 ${
                    isActive ? p.activeClass : p.inactiveClass
                  }`}
                >
                  <Icon size={14} />
                  <span>{p.label}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white/70 ml-0.5" />
                  )}
                </button>
              );
            })}

            {/* Premium badge — only shown when premium tab is active */}
            {isPremium && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20 ml-1">
                <Star size={10} className="text-violet-400 fill-violet-400" />
                <span className="text-[8px] font-black uppercase tracking-widest text-violet-400">Non-drop · Guaranteed</span>
              </div>
            )}
          </div>

          {/* Search + Categories + WA boost */}
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search
                className={`absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:${isPremium ? 'text-violet-500' : 'text-blue-500'} transition-colors`}
                size={18}
              />
              <input
                type="text"
                placeholder="Search Service ID or Name..."
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                className={`w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-6 font-bold text-sm ${accentFocus} outline-none transition-all shadow-inner text-slate-900 dark:text-white`}
              />
            </div>

            <div className="relative flex flex-col lg:flex-row gap-3">
              {/* Categories dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setCategoriesOpen(!categoriesOpen)}
                  className="flex items-center justify-between w-40 px-5 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl font-bold text-sm shadow-md hover:shadow-xl transition-all hover:bg-blue-50 dark:hover:bg-slate-800 focus:outline-none h-[42px]"
                >
                  Categories
                  <ChevronUp
                    className={`w-4 h-4 transform transition-transform duration-300 ${categoriesOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {categoriesOpen && (
                  <div className="absolute z-50 mt-2 w-60 max-h-72 overflow-y-auto bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2 backdrop-blur-sm">
                    <div className="space-y-1">
                      {categories.map(cat => (
                        <button
                          key={cat}
                          onClick={() => { setActiveCategory(cat); setVisibleCount(25); setCategoriesOpen(false); }}
                          className={`group w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold tracking-wide transition-all duration-200 flex items-center justify-between ${
                            activeCategory === cat
                              ? `${accentActive} text-white shadow-md`
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span>{cat}</span>
                          {activeCategory === cat && <span className="w-2 h-2 bg-white rounded-full" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* WhatsApp Boost */}
              <button
                onClick={handleWhatsAppBoost}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-xl transition-all active:scale-95 whitespace-nowrap h-[42px]"
              >
                <MessageCircle size={18} />
                <span>WhatsApp Boost</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky Mini Header ─────────────────────────────────────────────── */}
      {!showHeader && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300">
          <div className="max-w-6xl mx-auto space-y-2">

            {/* Mini provider tabs */}
            <div className="flex gap-1.5">
              {PROVIDERS.map(p => {
                const Icon = p.icon;
                const isActive = activeProvider === p.key;
                return (
                  <button
                    key={p.key}
                    onClick={() => handleProviderSwitch(p.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[8px] font-black uppercase tracking-widest transition-all ${
                      isActive ? p.activeClass : p.inactiveClass
                    }`}
                  >
                    <Icon size={10} />
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Mini search + categories */}
            <div className="flex flex-col md:flex-row gap-2 md:gap-3">
              <div className="flex-1 relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                <input
                  type="text"
                  placeholder="Search Services..."
                  value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setVisibleCount(25); }}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-bold text-xs focus:border-blue-600 outline-none transition-all"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:max-w-md">
                {categories.slice(0, 6).map(cat => (
                  <button
                    key={cat}
                    onClick={() => { setActiveCategory(cat); setVisibleCount(25); }}
                    className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest whitespace-nowrap transition-all border flex-shrink-0 ${
                      activeCategory === cat ? `${accentActive} text-white` : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}

                <button
                  onClick={handleWhatsAppBoost}
                  className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest whitespace-nowrap transition-all border border-green-600 flex-shrink-0 hover:bg-green-700"
                >
                  <MessageCircle size={12} />
                  <span>WA Boost</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Services Grid ──────────────────────────────────────────────────── */}
      <div className="mt-1.5 pt-1.5">

        {/* Desktop table */}
        <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2">
                <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">ID</th>
                <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Service Details</th>
                <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Rate / 1k</th>
                <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">Payload Limits</th>
                <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <Loader2 className={`mx-auto animate-spin mb-4 ${accentText}`} size={32} />
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.4em]">
                      {isPremium ? 'Loading Premium Services...' : 'Establishing Matrix Link...'}
                    </p>
                  </td>
                </tr>
              ) : visibleServices.length > 0 ? (
                visibleServices.map((service: any) => (
                  <tr key={service.service} className="hover:bg-blue-600/5 transition-all group cursor-default">
                    <td className={`px-8 py-6 font-black text-xs ${accentText}`}>#{service.service}</td>
                    <td className="px-8 py-6">
                      <div className="flex gap-2 mb-2">
                        {/* Premium badge */}
                        {isPremium && (
                          <span className="bg-violet-500/10 text-violet-500 border border-violet-500/20 text-[7px] font-black px-1.5 py-0.5 rounded-md">
                            PREMIUM
                          </span>
                        )}
                        {getStatusBadges(service.name).map((b, idx) => (
                          <span key={idx} className={`${b.color} border text-[7px] font-black px-1.5 py-0.5 rounded-md`}>{b.text}</span>
                        ))}
                      </div>
                      <p className="font-bold text-slate-900 dark:text-white text-sm leading-snug group-hover:text-blue-500 transition-colors">
                        {service.name}
                      </p>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5 flex items-center gap-1.5 opacity-60">
                        <Globe size={10} /> {service.category}
                      </p>
                    </td>
                    <td className="px-8 py-6">
                      <div className={`font-black text-slate-900 dark:text-white text-base`}>
                        {displayRate(service)}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">
                        {service.min.toLocaleString()} - {service.max.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <button
                        onClick={() => handleAddToOrder(service)}
                        className={`text-white p-2.5 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg ${accentBtn}`}
                      >
                        <PlusCircle size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Service mismatch: Sector empty
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-4">
          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className={`mx-auto animate-spin ${accentText}`} />
            </div>
          ) : (
            visibleServices.map((service: any) => (
              <div key={service.service} className="bg-white dark:bg-white/5 p-5 rounded-[1.8rem] border border-slate-200 dark:border-white/10 shadow-sm active:scale-[0.98] transition-all">
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-md ${isPremium ? 'text-violet-500 bg-violet-500/10' : 'text-blue-500 bg-blue-500/10'}`}>
                        ID: {service.service}
                      </span>
                      {isPremium && (
                        <span className="bg-violet-500/10 text-violet-500 border border-violet-500/20 text-[7px] font-black px-1.5 py-0.5 rounded-md">
                          PREMIUM
                        </span>
                      )}
                      {getStatusBadges(service.name).map((b, idx) => (
                        <span key={idx} className={`${b.color} border text-[7px] font-black px-1.5 py-0.5 rounded-md`}>{b.text}</span>
                      ))}
                    </div>
                    <h4 className="font-black text-slate-900 dark:text-white text-sm leading-tight tracking-tight">
                      {service.name}
                    </h4>
                  </div>
                  <button
                    onClick={() => handleAddToOrder(service)}
                    className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${accentBtn}`}
                  >
                    <PlusCircle size={20} />
                  </button>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-white/5">
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                    <p className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">
                      {displayRate(service)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Payload range</p>
                    <p className="text-[10px] font-black text-slate-500 tracking-tighter">
                      {service.min.toLocaleString()} - {service.max.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Load more */}
      {!loading && filteredServices.length > visibleCount && (
        <div className="flex flex-col items-center gap-6 mt-12 mb-10">
          <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${isPremium ? 'bg-violet-600' : 'bg-blue-600'}`}
              style={{ width: `${(visibleCount / filteredServices.length) * 100}%` }}
            />
          </div>
          <button
            onClick={handleLoadMore}
            className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-xs text-slate-900 dark:text-white hover:border-blue-500 hover:text-blue-500 transition-all shadow-xl shadow-black/5 active:scale-95"
          >
            Load More Services <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}

      {/* Scroll to top (mobile) */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-24 right-6 md:right-10 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-blue-600 shadow-2xl border border-slate-200 dark:border-white/10 z-50 md:hidden active:scale-90 transition-transform hover:bg-blue-600 hover:text-white"
      >
        <ChevronUp size={24} />
      </button>

      {/* Error state */}
      {error && !loading && (
        <div className="py-20 text-center">
          <div className="bg-red-500/10 text-red-500 p-8 rounded-[2rem] border border-red-500/20 max-w-sm mx-auto inline-block">
            <Zap size={24} className="mx-auto mb-3" />
            <p className="text-[10px] font-black uppercase tracking-widest">{error}</p>
            <button onClick={reloadCurrent} className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-[9px] font-black uppercase">
              Force Re-Entry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
