import React, { useState, useEffect, useMemo } from 'react';
import {
  Heart, Trash2, PlusCircle, Globe, Shield, Search,
  AlertTriangle, RefreshCw, ShoppingCart, Activity, ChevronRight, Loader2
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
  const [premiumServices, setPremiumServices] = useState<any[]>([]);
  const [validating, setValidating]           = useState(false);
  const [searchTerm, setSearchTerm]           = useState('');
  const [filterProvider, setFilterProvider]   = useState<'all' | ProviderKey>('all');
  const [lastValidated, setLastValidated]     = useState<string | null>(null);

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

  return (
    <div className="relative animate-fade-in pb-32">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm">
        <div className="max-w-5xl mx-auto space-y-4">

          {/* Title + buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none flex items-center gap-3">
                <Heart size={26} className="fill-rose-500 text-rose-500 shrink-0" />
                Favourites
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2 flex-wrap">
                <Activity size={10} className="text-rose-400 animate-pulse" />
                {count} saved · {lastValidated ? `Validated ${lastValidated}` : 'Validating...'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate('/dashboard/services')}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-slate-300 font-bold text-sm hover:border-blue-400 hover:text-blue-500 transition-all active:scale-95 whitespace-nowrap"
              >
                <Globe size={14} />
                Browse
              </button>
              <button
                onClick={loadAndValidate}
                disabled={validating}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-500 hover:text-blue-500 font-bold text-sm transition-all active:scale-95 disabled:opacity-60 whitespace-nowrap"
              >
                {validating
                  ? <Loader2 size={14} className="animate-spin" />
                  : <RefreshCw size={14} />
                }
                Validate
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
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-rose-400 transition-colors" size={16} />
              <input
                type="text"
                placeholder="Search by name, ID or category..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3 pl-11 pr-4 font-semibold text-sm focus:border-rose-400 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            {/* Provider filter pills */}
            <div className="flex gap-2 shrink-0">
              {([
                { key: 'all',     label: 'All',     icon: null },
                { key: 'default', label: 'Default', icon: Globe },
                { key: 'premium', label: 'Premium', icon: Shield },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setFilterProvider(key)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border font-bold text-sm transition-all whitespace-nowrap ${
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
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto mt-4 px-0">

        {/* Empty state */}
        {count === 0 ? (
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
              <Globe size={16} />Browse Services
            </button>
          </div>

        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10">
            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No matches</p>
            <button
              onClick={() => { setSearchTerm(''); setFilterProvider('all'); }}
              className="mt-3 text-xs font-bold text-blue-500 hover:underline"
            >
              Clear filters
            </button>
          </div>

        ) : (
          <div className="space-y-3">
            {filtered.map(fav => {
              const isPrem = fav.provider === 'premium';
              const accentText  = isPrem ? 'text-violet-600' : 'text-blue-600';
              const accentBg    = isPrem ? 'bg-violet-500/10 border-violet-500/20' : 'bg-blue-500/10 border-blue-500/20';
              const accentBtn   = isPrem ? 'bg-violet-600 hover:bg-violet-700' : 'bg-blue-600 hover:bg-blue-700';

              return (
                <div
                  key={`${fav.provider}-${fav.serviceId}`}
                  className={`rounded-2xl border transition-all ${
                    fav.stale
                      ? 'bg-amber-50/60 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20'
                      : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:shadow-md dark:hover:border-white/20'
                  }`}
                >
                  {/* ── Top row: ID + name + stale + provider + delete ── */}
                  <div className="p-4 md:p-5">
                    <div className="flex items-start gap-3">

                      {/* Left: badges + name + category */}
                      <div className="flex-1 min-w-0">
                        {/* Badge row */}
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${accentBg} ${accentText}`}>
                            #{fav.serviceId}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border flex items-center gap-1 ${accentBg} ${accentText}`}>
                            {isPrem ? <Shield size={9} /> : <Globe size={9} />}
                            {isPrem ? 'Premium' : 'Default'}
                          </span>
                          {fav.stale && (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30">
                              UNAVAILABLE
                            </span>
                          )}
                        </div>

                        {/* Service name */}
                        <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">
                          {fav.name}
                        </p>

                        {/* Category */}
                        <p className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1">
                          <Globe size={10} className="shrink-0" />
                          <span className="truncate">{fav.category}</span>
                        </p>
                      </div>

                      {/* Right: delete button */}
                      <button
                        onClick={() => removeFavourite(fav.serviceId, fav.provider)}
                        className="shrink-0 p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                        title="Remove from favourites"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* ── Bottom row: rate + min/max + order button ── */}
                    <div className="flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-white/5">

                      {/* Rate */}
                      <div className="min-w-[110px]">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                        <p className={`text-base font-black leading-none ${accentText}`}>
                          {getDisplayRate(fav.provider, fav.rate)}
                        </p>
                      </div>

                      {/* Divider */}
                      <div className="h-8 w-px bg-slate-100 dark:bg-white/10 hidden sm:block" />

                      {/* Min */}
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Min</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                          {Number(fav.min).toLocaleString()}
                        </p>
                      </div>

                      <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />

                      {/* Max */}
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Max</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                          {Number(fav.max).toLocaleString()}
                        </p>
                      </div>

                      {/* Order button — pushed to end */}
                      {!fav.stale && (
                        <button
                          onClick={() => handleOrder(fav)}
                          className={`ml-auto flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-black transition-all shadow-md active:scale-95 whitespace-nowrap ${accentBtn}`}
                        >
                          <ShoppingCart size={15} />
                          Place Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
