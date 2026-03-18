import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Heart, Trash2, Globe, Shield, Search,
  AlertTriangle, RefreshCw, ShoppingCart, Activity, ChevronRight,
  Loader2, ChevronUp, X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFavourites } from './Usefavourites';
import type { FavouriteService, ProviderKey } from './Usefavourites';

const SERVICES_WORKER = import.meta.env.VITE_SERVICES_WORKER_URL
                     || 'https://smm-services-cache.sitewasd2026.workers.dev';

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

export default function FavouritesPageView({ scrollContainerRef }: any) {
  const navigate = useNavigate();
  const { favourites, removeFavourite, clearStale, validateFavourites, count } = useFavourites();

  const [defaultServices, setDefaultServices] = useState<any[]>([]);
  const [premiumServices, setPremiumServices]  = useState<any[]>([]);
  const [validating, setValidating]            = useState(false);
  const [searchTerm, setSearchTerm]            = useState('');
  const [filterProvider, setFilterProvider]    = useState<'all' | ProviderKey>('all');
  const [lastValidated, setLastValidated]      = useState<string | null>(null);

  // ── Scroll-hide header (mirrors ServicesPageView exactly) ─────────────────
  const [showHeader, setShowHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowHeader(!(y > lastScrollY && y > 80));
      setLastScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lastScrollY]);

  const scrollToTop = () => {
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setShowHeader(true);
    setLastScrollY(0);
  };

  // ── Load & validate ───────────────────────────────────────────────────────
  const loadAndValidate = async () => {
    setValidating(true);
    try {
      const [defData, premData] = await Promise.all([
        fetch(`${SERVICES_WORKER}/api/services`).then(r => r.json()).catch(() => []),
        fetch(`${SERVICES_WORKER}/api/premium-services`).then(r => r.json()).catch(() => []),
      ]);
      const def  = Array.isArray(defData)  ? defData  : [];
      const prem = Array.isArray(premData) ? premData : [];
      setDefaultServices(def);
      setPremiumServices(prem);
      validateFavourites(def, prem);
      setLastValidated(new Date().toLocaleTimeString());
    } finally {
      setValidating(false);
    }
  };

  useEffect(() => { loadAndValidate(); }, []);

  // ── Filter ────────────────────────────────────────────────────────────────
  const filtered = useMemo(() =>
    favourites.filter(f => {
      const matchSearch =
        f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.serviceId.includes(searchTerm) ||
        f.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchProvider = filterProvider === 'all' || f.provider === filterProvider;
      return matchSearch && matchProvider;
    }),
    [favourites, searchTerm, filterProvider]
  );

  const staleCount = favourites.filter(f => f.stale).length;

  // ── Order handler ─────────────────────────────────────────────────────────
  const handleOrder = (fav: FavouriteService) => {
    const liveList = fav.provider === 'premium' ? premiumServices : defaultServices;
    const live = liveList.find(s => s.service.toString() === fav.serviceId);
    navigate('/dashboard/orders', {
      state: {
        provider: fav.provider,
        selectedService: {
          id:   fav.serviceId,
          name: live?.name ?? fav.name,
          rate: live?.rate ?? fav.rate,
          min:  live?.min  ?? fav.min,
          max:  live?.max  ?? fav.max,
        }
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      <div ref={topRef} className="absolute top-0 left-0 w-0 h-0" />

      {/* ── Main Header — scroll-hides exactly like ServicesPageView ─────── */}
      <div className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'}`}>
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          {/* Title + action buttons */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none flex items-center gap-3">
                <Heart size={26} className="fill-rose-500 text-rose-500 shrink-0" />
                Favourites
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2 flex-wrap">
                <Activity size={10} className="text-rose-400 animate-pulse" />
                {count} saved
                {lastValidated && (
                  <span className="text-slate-300 dark:text-slate-600">· Validated {lastValidated}</span>
                )}
              </p>
            </div>

            {/* Desktop action buttons */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => navigate('/dashboard/services')}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-slate-300 font-bold text-sm hover:border-blue-400 hover:text-blue-500 transition-all active:scale-95 whitespace-nowrap"
              >
                <Globe size={14} />
                Browse Services
              </button>
              <button
                onClick={loadAndValidate}
                disabled={validating}
                className="flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95 disabled:opacity-60"
              >
                {validating
                  ? <Loader2 size={14} className="animate-spin" />
                  : <RefreshCw size={14} />
                }
                <span className="text-xs font-black uppercase tracking-widest">Validate</span>
              </button>
            </div>
          </div>

          {/* Stale banner */}
          {staleCount > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-2xl">
              <div className="flex items-start gap-3">
                <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                    {staleCount} service{staleCount > 1 ? 's' : ''} no longer available
                  </p>
                  <p className="text-xs text-amber-600/70 dark:text-amber-500/70 mt-0.5">
                    These were removed from the provider's catalogue since you saved them.
                  </p>
                </div>
              </div>
              <button
                onClick={clearStale}
                className="px-4 py-2 bg-amber-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-600 transition-all shrink-0 self-start sm:self-auto"
              >
                Remove all
              </button>
            </div>
          )}

          {/* Search + provider filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-rose-400 transition-colors"
                size={18}
              />
              <input
                type="text"
                placeholder="Search by name, ID or category..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm focus:border-rose-400 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div className="flex gap-2 shrink-0 flex-wrap">
              {([
                { key: 'all',     label: 'All'     },
                { key: 'default', label: 'Default', icon: Globe   },
                { key: 'premium', label: 'Premium', icon: Shield  },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setFilterProvider(key)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border font-bold text-sm transition-all whitespace-nowrap active:scale-95 ${
                    filterProvider === key
                      ? key === 'premium'
                        ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/20'
                        : key === 'default'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-slate-400'
                  }`}
                >
                  {Icon && <Icon size={13} />}
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Active filter clear pill */}
          {filterProvider !== 'all' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Filtered by:</span>
              <button
                onClick={() => setFilterProvider('all')}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all bg-rose-500/10 text-rose-600 border-rose-500/20 hover:bg-rose-500/20"
              >
                {filterProvider === 'premium' ? 'Premium' : 'Default'} <X size={11} />
              </button>
            </div>
          )}

        </div>
      </div>

      {/* ── Sticky Mini Header — appears when main header scrolls away ────── */}
      {!showHeader && (
        <div className="sticky top-0 z-30 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto space-y-2">

            {/* Mini provider filters */}
            <div className="flex gap-1.5 items-center flex-wrap">
              {([
                { key: 'all',     label: 'All'     },
                { key: 'default', label: 'Default', icon: Globe  },
                { key: 'premium', label: 'Premium', icon: Shield },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setFilterProvider(key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-widest transition-all ${
                    filterProvider === key
                      ? key === 'premium'
                        ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/25'
                        : key === 'default'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/25'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:border-slate-400 hover:text-slate-600'
                  }`}
                >
                  {Icon && <Icon size={11} />}
                  {label}
                </button>
              ))}

              {filterProvider !== 'all' && (
                <button
                  onClick={() => setFilterProvider('all')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-slate-100 dark:bg-white/10 text-slate-500 border border-slate-200 dark:border-white/10 ml-1"
                >
                  {filterProvider === 'premium' ? 'Premium' : 'Default'} <X size={10} />
                </button>
              )}

              {/* Heart count badge */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 text-rose-500 text-xs font-black ml-auto">
                <Heart size={11} className="fill-rose-500" />
                {count > 0 && <span>{count}</span>}
              </div>
            </div>

            {/* Mini search */}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Search favourites..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-semibold text-sm focus:border-rose-400 outline-none transition-all text-slate-900 dark:text-white"
                />
              </div>
              <button
                onClick={loadAndValidate}
                disabled={validating}
                className="flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-500 hover:text-blue-500 text-sm font-bold hover:border-blue-400 transition-all disabled:opacity-60"
              >
                {validating
                  ? <Loader2 size={14} className="animate-spin" />
                  : <RefreshCw size={14} />
                }
                <span className="hidden sm:inline text-xs font-black uppercase tracking-widest">Validate</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── Content Area ──────────────────────────────────────────────────── */}
      <div className="mt-3 pt-1">

        {/* Loading / validating state */}
        {validating && favourites.length === 0 ? (
          <div className="py-24 text-center">
            <Loader2 className="mx-auto animate-spin text-rose-400 mb-4" size={32} />
            <p className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">
              Validating Favourites...
            </p>
          </div>

        ) : count === 0 ? (
          /* ── Empty state ── */
          <div className="py-24 text-center">
            <div className="w-20 h-20 bg-rose-50 dark:bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart size={36} className="text-rose-300 dark:text-rose-500/40" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No favourites yet</h3>
            <p className="text-sm text-slate-500 mb-8 max-w-xs mx-auto leading-relaxed">
              Tap the heart icon on any service to save it here for quick access.
            </p>
            <button
              onClick={() => navigate('/dashboard/services')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-95"
            >
              <Globe size={16} />
              Browse Services
            </button>
          </div>

        ) : filtered.length === 0 ? (
          /* ── No search results ── */
          <div className="py-16 text-center bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 shadow-sm">
            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No matches</p>
            <button
              onClick={() => { setSearchTerm(''); setFilterProvider('all'); }}
              className="mt-3 text-xs font-bold text-blue-500 hover:underline"
            >
              Clear filters
            </button>
          </div>

        ) : (
          /* ── Favourites list — Desktop table + Mobile cards ── */
          <>
            {/* Desktop table — hidden on mobile */}
            <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-24">ID</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Service Details</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-40">Rate / 1k</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-48">Min – Max</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 text-center w-28">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {filtered.map((fav: FavouriteService) => {
                    const isPrem     = fav.provider === 'premium';
                    const accentText = isPrem ? 'text-violet-600' : 'text-blue-600';
                    const accentBg   = isPrem ? 'bg-violet-500/10 border-violet-500/20 text-violet-600' : 'bg-blue-500/10 border-blue-500/20 text-blue-600';
                    const accentBtn  = isPrem ? 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20';

                    return (
                      <tr
                        key={`${fav.provider}-${fav.serviceId}`}
                        className={`transition-all group cursor-default ${fav.stale ? 'bg-amber-50/50 dark:bg-amber-500/5' : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.03]'}`}
                      >
                        <td className={`px-8 py-5 font-black text-sm ${accentText}`}>#{fav.serviceId}</td>
                        <td className="px-8 py-5">
                          <div className="flex gap-1.5 mb-2 flex-wrap">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border flex items-center gap-1 ${accentBg}`}>
                              {isPrem ? <Shield size={9} /> : <Globe size={9} />}
                              {isPrem ? 'Premium' : 'Default'}
                            </span>
                            {fav.stale && (
                              <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30">
                                UNAVAILABLE
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug group-hover:text-blue-500 transition-colors">{fav.name}</p>
                          <p className="text-xs font-medium text-slate-400 mt-1.5 flex items-center gap-1.5">
                            <Globe size={11} /> {fav.category}
                          </p>
                        </td>
                        <td className="px-8 py-5">
                          <div className={`font-black text-base ${accentText}`}>{getDisplayRate(fav.provider, fav.rate)}</div>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">per 1,000</p>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">
                              {Number(fav.min).toLocaleString()}
                            </span>
                            <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 shrink-0" />
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">
                              {Number(fav.max).toLocaleString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => removeFavourite(fav.serviceId, fav.provider)}
                              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                            {!fav.stale && (
                              <button
                                onClick={() => handleOrder(fav)}
                                className={`text-white p-2.5 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg ${accentBtn}`}
                              >
                                <ShoppingCart size={18} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards — md:hidden */}
            <div className="md:hidden space-y-3">
              {filtered.map((fav: FavouriteService) => {
                const isPrem     = fav.provider === 'premium';
                const accentText = isPrem ? 'text-violet-600' : 'text-blue-600';
                const accentBg   = isPrem ? 'bg-violet-500/10 border-violet-500/20 text-violet-600' : 'bg-blue-500/10 border-blue-500/20 text-blue-600';
                const accentBtn  = isPrem ? 'bg-violet-600 hover:bg-violet-700' : 'bg-blue-600 hover:bg-blue-700';

                return (
                  <div
                    key={`${fav.provider}-${fav.serviceId}`}
                    className={`bg-white dark:bg-white/5 p-4 rounded-2xl border shadow-sm ${fav.stale ? 'border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/5' : 'border-slate-200 dark:border-white/10'}`}
                  >
                    {/* Top: badges + name + delete */}
                    <div className="flex justify-between items-start gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${accentBg}`}>
                            #{fav.serviceId}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border flex items-center gap-1 ${accentBg}`}>
                            {isPrem ? <Shield size={9} /> : <Globe size={9} />}
                            {isPrem ? 'Premium' : 'Default'}
                          </span>
                          {fav.stale && (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30">
                              UNAVAILABLE
                            </span>
                          )}
                        </div>
                        <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">{fav.name}</h4>
                        <p className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1">
                          <Globe size={10} className="shrink-0" />
                          <span className="truncate">{fav.category}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => removeFavourite(fav.serviceId, fav.provider)}
                        className="shrink-0 p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* Bottom: rate + min/max + order */}
                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                        <p className={`text-base font-black leading-none ${accentText}`}>
                          {getDisplayRate(fav.provider, fav.rate)}
                        </p>
                      </div>
                      <div className="h-7 w-px bg-slate-100 dark:bg-white/10" />
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Min</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{Number(fav.min).toLocaleString()}</p>
                      </div>
                      <ChevronRight size={13} className="text-slate-300 dark:text-slate-600 shrink-0" />
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Max</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{Number(fav.max).toLocaleString()}</p>
                      </div>
                      {!fav.stale && (
                        <button
                          onClick={() => handleOrder(fav)}
                          className={`ml-auto flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-black transition-all shadow-md active:scale-95 whitespace-nowrap ${accentBtn}`}
                        >
                          <ShoppingCart size={15} />
                          Order
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Results count */}
        {filtered.length > 0 && (
          <p className="text-center text-xs text-slate-400 font-medium mt-6">
            Showing {filtered.length} of {count} saved service{count !== 1 ? 's' : ''}
          </p>
        )}

      </div>

      {/* ── Scroll to top — mobile only (mirrors ServicesPageView) ─────────── */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-24 right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-rose-500 shadow-2xl border border-slate-200 dark:border-white/10 z-30 md:hidden active:scale-90 transition-transform hover:bg-rose-500 hover:text-white"
      >
        <ChevronUp size={24} />
      </button>

    </div>
  );
}
