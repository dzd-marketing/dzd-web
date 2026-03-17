import React, { useState, useEffect, useMemo } from 'react';
import {
  Heart, Trash2, PlusCircle, Globe, Shield, Search, ArrowRight,
  AlertTriangle, RefreshCw, ShoppingCart, X, Star, Activity, ChevronRight, Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFavourites } from './useFavourites';
import type { FavouriteService, ProviderKey } from './usefavourites';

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

  // ── Load live services for validation ────────────────────────────────────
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

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = useMemo(() =>
    favourites.filter(f => {
      const matchSearch = f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.serviceId.includes(searchTerm) ||
        f.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchProvider = filterProvider === 'all' || f.provider === filterProvider;
      return matchSearch && matchProvider;
    }),
    [favourites, searchTerm, filterProvider]
  );

  const staleCount = favourites.filter(f => f.stale).length;

  // ── Navigate to order with correct provider ───────────────────────────────
  const handleOrder = (fav: FavouriteService) => {
    // Get fresh rate from live services if available
    const liveList = fav.provider === 'premium' ? premiumServices : defaultServices;
    const live = liveList.find(s => s.service.toString() === fav.serviceId);

    navigate('/dashboard/orders', {
      state: {
        provider: fav.provider,
        selectedService: {
          id: fav.serviceId,
          name: live?.name   ?? fav.name,
          rate: live?.rate   ?? fav.rate,
          min:  live?.min    ?? fav.min,
          max:  live?.max    ?? fav.max,
        }
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm">
        <div className="max-w-6xl mx-auto space-y-4">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none flex items-center gap-3">
                <Heart size={28} className="fill-rose-500 text-rose-500" />
                Favourites
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2">
                <Activity size={10} className="text-rose-400 animate-pulse" />
                {count} saved services
                {lastValidated && <span className="text-slate-300 dark:text-slate-600">· Validated at {lastValidated}</span>}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/dashboard/services')}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-slate-300 font-bold text-sm hover:border-blue-400 hover:text-blue-500 transition-all active:scale-95">
                <Globe size={14} />
                Browse Services
              </button>
              <button onClick={loadAndValidate} disabled={validating}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-500 hover:text-blue-500 font-bold text-sm transition-all active:scale-95">
                <RefreshCw size={14} className={validating ? 'animate-spin' : ''} />
                <span className="text-xs font-black uppercase tracking-widest">Validate</span>
              </button>
            </div>
          </div>

          {/* Stale warning banner */}
          {staleCount > 0 && (
            <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <AlertTriangle size={18} className="text-amber-500 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                    {staleCount} service{staleCount > 1 ? 's' : ''} no longer available
                  </p>
                  <p className="text-xs text-amber-600/70 dark:text-amber-500/70 mt-0.5">
                    These services were removed from the provider's catalogue since you saved them.
                  </p>
                </div>
              </div>
              <button onClick={clearStale}
                className="px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-amber-600 transition-all shrink-0 ml-3">
                Remove all
              </button>
            </div>
          )}

          {/* Search + filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-rose-400 transition-colors" size={17} />
              <input type="text" placeholder="Search your favourites..." value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 pl-12 pr-4 font-semibold text-sm focus:border-rose-400 outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400" />
            </div>
            <div className="flex gap-2">
              {(['all', 'default', 'premium'] as const).map(key => (
                <button key={key} onClick={() => setFilterProvider(key)}
                  className={`px-4 py-2.5 rounded-xl border font-bold text-sm transition-all capitalize ${
                    filterProvider === key
                      ? key === 'premium' ? 'bg-violet-600 text-white border-violet-600' : key === 'default' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 border-slate-800 dark:border-white'
                      : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10 hover:border-slate-400'
                  }`}>
                  {key === 'all' ? 'All' : key === 'default' ? <><Globe size={13} className="inline mr-1.5" />Default</> : <><Shield size={13} className="inline mr-1.5" />Premium</>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto mt-4">

        {count === 0 ? (
          // Empty state
          <div className="py-24 text-center">
            <div className="w-20 h-20 bg-rose-50 dark:bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart size={36} className="text-rose-300 dark:text-rose-500/50" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No favourites yet</h3>
            <p className="text-sm text-slate-500 mb-8 max-w-sm mx-auto">
              Browse services and tap the heart icon to save your favourite services here for quick access.
            </p>
            <button onClick={() => navigate('/dashboard/services')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-95">
              <Globe size={16} />Browse Services
            </button>
          </div>

        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 mt-4">
            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No matches</p>
            <button onClick={() => { setSearchTerm(''); setFilterProvider('all'); }} className="mt-3 text-xs font-bold text-blue-500 hover:underline">Clear filters</button>
          </div>

        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-24">ID</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400">Service</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-32">Provider</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-40">Rate / 1k</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 w-44">Min – Max</th>
                    <th className="px-8 py-5 text-xs font-black uppercase tracking-widest text-slate-400 text-center w-32">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {filtered.map(fav => {
                    const isPrem = fav.provider === 'premium';
                    return (
                      <tr key={`${fav.provider}-${fav.serviceId}`}
                        className={`transition-all group cursor-default ${fav.stale ? 'opacity-50 bg-amber-50/50 dark:bg-amber-500/5' : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.03]'}`}>
                        <td className={`px-8 py-5 font-black text-sm ${isPrem ? 'text-violet-600' : 'text-blue-600'}`}>
                          #{fav.serviceId}
                          {fav.stale && <span className="ml-1.5 text-[9px] text-amber-500 font-black bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 rounded-full">UNAVAILABLE</span>}
                        </td>
                        <td className="px-8 py-5">
                          <p className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">{fav.name}</p>
                          <p className="text-xs font-medium text-slate-400 mt-1 flex items-center gap-1.5"><Globe size={11} />{fav.category}</p>
                        </td>
                        <td className="px-8 py-5">
                          <span className={`text-xs font-black px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 w-fit ${isPrem ? 'bg-violet-500/10 text-violet-600 border-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>
                            {isPrem ? <Shield size={11}/> : <Globe size={11}/>}
                            {isPrem ? 'Premium' : 'Default'}
                          </span>
                        </td>
                        <td className="px-8 py-5">
                          <div className={`font-black text-base ${isPrem ? 'text-violet-600' : 'text-blue-600'}`}>{getDisplayRate(fav.provider, fav.rate)}</div>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">per 1,000</p>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">{Number(fav.min).toLocaleString()}</span>
                            <ChevronRight size={12} className="text-slate-300 shrink-0" />
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">{Number(fav.max).toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => removeFavourite(fav.serviceId, fav.provider)}
                              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all">
                              <Trash2 size={15} />
                            </button>
                            {!fav.stale && (
                              <button onClick={() => handleOrder(fav)}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-xs font-black transition-all shadow-sm hover:shadow-md active:scale-95 ${isPrem ? 'bg-violet-600 hover:bg-violet-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                                <PlusCircle size={14} />Order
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

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {filtered.map(fav => {
                const isPrem = fav.provider === 'premium';
                return (
                  <div key={`${fav.provider}-${fav.serviceId}`}
                    className={`p-4 rounded-2xl border shadow-sm ${fav.stale ? 'bg-amber-50/80 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20 opacity-60' : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10'}`}>
                    <div className="flex justify-between items-start gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${isPrem ? 'text-violet-600 bg-violet-500/10 border-violet-500/20' : 'text-blue-600 bg-blue-500/10 border-blue-500/20'}`}>
                            #{fav.serviceId}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border flex items-center gap-1 ${isPrem ? 'bg-violet-500/10 text-violet-600 border-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>
                            {isPrem ? <Shield size={9}/> : <Globe size={9}/>}{isPrem ? 'Premium' : 'Default'}
                          </span>
                          {fav.stale && <span className="text-[9px] text-amber-600 font-black bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-500/30">UNAVAILABLE</span>}
                        </div>
                        <h4 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug">{fav.name}</h4>
                        <p className="text-xs text-slate-400 font-medium mt-1 flex items-center gap-1"><Globe size={10}/>{fav.category}</p>
                      </div>
                      <button onClick={() => removeFavourite(fav.serviceId, fav.provider)}
                        className="p-2 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all shrink-0">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Rate / 1k</p>
                        <p className={`text-base font-black ${isPrem ? 'text-violet-600' : 'text-blue-600'}`}>{getDisplayRate(fav.provider, fav.rate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Min – Max</p>
                        <p className="text-xs font-bold text-slate-500">{Number(fav.min).toLocaleString()} – {Number(fav.max).toLocaleString()}</p>
                      </div>
                    </div>
                    {!fav.stale && (
                      <button onClick={() => handleOrder(fav)}
                        className={`w-full mt-3 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-sm font-black transition-all active:scale-95 ${isPrem ? 'bg-violet-600 hover:bg-violet-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                        <ShoppingCart size={15} />Place Order
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
