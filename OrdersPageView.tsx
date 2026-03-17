import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, Loader2, RefreshCw, PlusCircle, Activity, Zap, ArrowRight,
  ChevronUp, Clock, CheckCircle, XCircle, AlertCircle, Eye, Filter,
  Calendar, ShoppingCart, Link2, DollarSign, Hash, Send, Copy, Wallet,
  Shield, Globe
} from 'lucide-react';
import { auth, db } from './firebase';
import { saveOrderToFirestore, getUserOrders, updateOrderStatus } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useLocation, useNavigate } from 'react-router-dom';

// ─── Env vars ─────────────────────────────────────────────────────────────────
const EXCHANGE_API    = import.meta.env.VITE_EXCHANGE_API;
const WORKER_URL      = import.meta.env.VITE_WORKER_URL;          // billing  → dzd-billing-api.sitewasd2026.workers.dev
const SERVICES_WORKER = import.meta.env.VITE_SERVICES_WORKER_URL  // services → smm-services-cache.sitewasd2026.workers.dev
                     || 'https://smm-services-cache.sitewasd2026.workers.dev'; // fallback if env var missing
const SMM_PROXY_URL   = '/api/smm-proxy';

const SIX_HOURS_IN_MS = 6 * 60 * 60 * 1000;

// ─── Provider config ──────────────────────────────────────────────────────────
type ProviderKey = 'default' | 'premium';

const PROVIDERS: Record<ProviderKey, {
  label: string;
  icon: any;
  activeClass: string;
  inactiveClass: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  accentButton: string;
}> = {
  default: {
    label: 'Default',
    icon: Globe,
    activeClass: 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/25',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10 hover:border-blue-400 hover:text-blue-500',
    accentText: 'text-blue-600',
    accentBg: 'bg-blue-600/5',
    accentBorder: 'border-blue-600/20',
    accentButton: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20',
  },
  premium: {
    label: 'Premium',
    icon: Shield,
    activeClass: 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/25',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10 hover:border-violet-400 hover:text-violet-500',
    accentText: 'text-violet-600',
    accentBg: 'bg-violet-600/5',
    accentBorder: 'border-violet-600/20',
    accentButton: 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20',
  },
};

// ─── API call helpers ──────────────────────────────────────────────────────────
// Both providers go through the same Vercel proxy.
// The proxy reads the `provider` field and injects the correct secret key
// server-side — no API keys are ever in the browser bundle.

const callProxy = async (provider: ProviderKey, params: Record<string, string>) => {
  const res = await fetch(SMM_PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, ...params }),
  });
  if (!res.ok) throw new Error(`Proxy error: ${res.status}`);
  return res.json();
};

// Convenience wrappers so the rest of the code stays readable
const fetchDefaultApi  = (params: Record<string, string>) => callProxy('default',  params);
const fetchPremiumApi  = (params: Record<string, string>) => callProxy('premium', params);

// ─── Fetch services from worker ───────────────────────────────────────────────
const fetchDefaultServicesFromWorker = async () => {
  const res = await fetch(`${SERVICES_WORKER}/api/services`);
  if (!res.ok) throw new Error(`Worker error: ${res.status}`);
  return res.json();
};

const fetchPremiumServicesFromWorker = async () => {
  const res = await fetch(`${SERVICES_WORKER}/api/premium-services`);
  if (!res.ok) throw new Error(`Worker error: ${res.status}`);
  return res.json();
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const parseRate = (rate: any): number => {
  if (typeof rate === 'number') return rate;
  if (typeof rate === 'string') return parseFloat(rate.replace(/,/g, '')) || 0;
  return 0;
};

// Default provider: rate is raw USD/1000 → apply 65% profit for display
const defaultRateLkr = (rate: any): number => {
  const r = parseRate(rate);
  return r + r * 0.65;
};

const defaultPriceLkr = (qty: number, rate: any): number => {
  return (qty / 1000) * defaultRateLkr(rate);
};

// Premium provider: rate already stored in LKR WITH profit — use as-is
const premiumRateLkr = (rate: any): number => parseRate(rate);

const premiumPriceLkr = (qty: number, rate: any): number => {
  return (qty / 1000) * premiumRateLkr(rate);
};

// Unified helpers — pick correct formula based on provider
const getRateLkr = (provider: ProviderKey, rate: any): number =>
  provider === 'premium' ? premiumRateLkr(rate) : defaultRateLkr(rate);

const getPriceLkr = (provider: ProviderKey, qty: number, rate: any): number =>
  provider === 'premium' ? premiumPriceLkr(qty, rate) : defaultPriceLkr(qty, rate);

const convertLkrToUsd = (lkr: number, rate: number) => lkr / rate;

// ─── Status badge ─────────────────────────────────────────────────────────────
const getOrderStatusBadge = (status: string) => {
  const lower = status?.toLowerCase() || '';
  if (lower.includes('completed') || lower.includes('done') || lower.includes('success'))
    return { text: 'COMPLETED', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', icon: CheckCircle };
  if (lower.includes('processing') || lower.includes('in progress'))
    return { text: 'PROCESSING', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20', icon: Clock };
  if (lower.includes('pending') || lower.includes('waiting'))
    return { text: 'PENDING', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: AlertCircle };
  if (lower.includes('cancel') || lower.includes('failed') || lower.includes('error'))
    return { text: 'CANCELED', color: 'bg-red-500/10 text-red-500 border-red-500/20', icon: XCircle };
  if (lower.includes('partial'))
    return { text: 'PARTIAL', color: 'bg-orange-500/10 text-orange-500 border-orange-500/20', icon: AlertCircle };
  if (lower.includes('refund'))
    return { text: 'REFUNDED', color: 'bg-purple-500/10 text-purple-500 border-purple-500/20', icon: XCircle };
  return { text: status?.toUpperCase() || 'UNKNOWN', color: 'bg-slate-500/10 text-slate-500 border-slate-500/20', icon: AlertCircle };
};

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d));

// ─── Component ────────────────────────────────────────────────────────────────
export default function OrdersPageView({ scrollContainerRef }: any) {
  const location = useLocation();
  const navigate  = useNavigate();

  // Refs
  const dropdownRef     = useRef(null);
  const dateDropdownRef = useRef(null);
  const topRef          = useRef<HTMLDivElement>(null);

  // Auth
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Provider tab — default is 'default', auto-switched when navigating from Premium services
  const [activeProvider, setActiveProvider] = useState<ProviderKey>('default');

  // View toggle
  const [activeView, setActiveView] = useState<'orders' | 'new'>('orders');

  // UI state
  const [filterOpen,      setFilterOpen]      = useState(false);
  const [dateFilterOpen,  setDateFilterOpen]  = useState(false);
  const [searchTerm,      setSearchTerm]      = useState('');
  const [activeStatus,    setActiveStatus]    = useState('All');
  const [showHeader,      setShowHeader]      = useState(true);
  const [lastScrollY,     setLastScrollY]     = useState(0);
  const [dateRange,       setDateRange]       = useState('Last 30 days');

  // Data state
  const [orders,            setOrders]            = useState<any[]>([]);
  const [defaultServices,   setDefaultServices]   = useState<any[]>([]);
  const [premiumServices,   setPremiumServices]   = useState<any[]>([]);
  const [loadingServices,   setLoadingServices]   = useState(false);
  const [loading,           setLoading]           = useState(false);
  const [error,             setError]             = useState('');
  const [visibleCount,      setVisibleCount]      = useState(20);
  const [refreshing,        setRefreshing]        = useState(false);

  // Order form state
  const [selectedService,     setSelectedService]     = useState('');
  const [selectedServiceId,   setSelectedServiceId]   = useState('');
  const [serviceDetails,      setServiceDetails]      = useState<any>(null);
  const [link,                setLink]                = useState('');
  const [quantity,            setQuantity]            = useState('');
  const [customComments,      setCustomComments]      = useState('');
  const [usernames,           setUsernames]           = useState('');
  const [orderLoading,        setOrderLoading]        = useState(false);
  const [orderSuccess,        setOrderSuccess]        = useState<any>(null);
  const [orderError,          setOrderError]          = useState('');
  const [serviceSearch,       setServiceSearch]       = useState('');
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [navigationLoading,   setNavigationLoading]   = useState(false);

  // Wallet
  const [userBalance,         setUserBalance]         = useState({ total_balance: '0.00', pending_balance: '0.00' });
  const [insufficientBalance, setInsufficientBalance] = useState(false);

  // Exchange rate
  const [usdRate, setUsdRate] = useState(310);

  // Refresh cooldown
  const [lastRefresh, setLastRefresh] = useState(0);

  const PAGE_SIZE = 30;

  // ── Derived: services list for current provider ──────────────────────────
  const services = activeProvider === 'premium' ? premiumServices : defaultServices;
  const p = PROVIDERS[activeProvider]; // shorthand for current provider config

  // ─────────────────────────────────────────────────────────────────────────
  // EXCHANGE RATE
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchRate = async () => {
      try {
        const res  = await fetch(EXCHANGE_API);
        const data = await res.json();
        if (data.result === 'success') setUsdRate(data.conversion_rates.LKR);
      } catch { /* keep default 310 */ }
    };
    fetchRate();
    const id = setInterval(fetchRate, SIX_HOURS_IN_MS);
    return () => clearInterval(id);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // WALLET BALANCE
  // ─────────────────────────────────────────────────────────────────────────
  const fetchUserBalance = async (uid: string) => {
    try {
      const res  = await fetch(`${WORKER_URL}/get-balance?userId=${uid}`);
      const data = await res.json();
      setUserBalance({
        total_balance:   parseFloat(data.total_balance   || 0).toFixed(2),
        pending_balance: parseFloat(data.pending_balance || 0).toFixed(2),
      });
    } catch { /* silent */ }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // AUTH
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      setCurrentUser(user);
      if (user) fetchUserBalance(user.uid);
      else setOrders([]);
    });
    return () => unsub();
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // NAVIGATION STATE — auto-detect provider + service from Services page
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const state = location.state as any;
    if (!state?.selectedService) return;

    window.scrollTo({ top: 0, behavior: 'smooth' });
    setNavigationLoading(true);
    setActiveView('new');

    // Auto-switch provider tab if the service came from the premium tab
    const incomingProvider: ProviderKey = state.provider === 'premium' ? 'premium' : 'default';
    setActiveProvider(incomingProvider);

    const { id, name, rate, min, max } = state.selectedService;
    setSelectedService(name);
    setSelectedServiceId(id);

    setTimeout(() => {
      setServiceDetails({ service: parseInt(id), name, rate, min, max });
      setQuantity(min.toString());
      setNavigationLoading(false);
    }, 500);

    navigate(location.pathname, { replace: true, state: {} });
  }, [location.state, navigate]);

  // ─────────────────────────────────────────────────────────────────────────
  // LOAD SERVICES
  // ─────────────────────────────────────────────────────────────────────────
  const loadDefaultServices = async () => {
    try {
      const data = await fetchDefaultServicesFromWorker();
      if (Array.isArray(data)) setDefaultServices(data);
    } catch { /* silent */ }
  };

  const loadPremiumServices = async () => {
    try {
      const data = await fetchPremiumServicesFromWorker();
      if (Array.isArray(data)) setPremiumServices(data);
    } catch { /* silent */ }
  };

  useEffect(() => {
    setLoadingServices(true);
    Promise.all([loadDefaultServices(), loadPremiumServices()])
      .finally(() => setLoadingServices(false));
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // LOAD ORDERS
  // ─────────────────────────────────────────────────────────────────────────
  const loadUserOrders = async () => {
    if (!currentUser) { setOrders([]); return; }
    setLoading(true); setError('');
    try {
      const userOrders = await getUserOrders(currentUser.uid);
      setOrders(userOrders);
    } catch {
      setError('Failed to load your orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && activeView === 'orders') loadUserOrders();
  }, [currentUser, activeView]);

  // ─────────────────────────────────────────────────────────────────────────
  // REFRESH ORDER STATUSES
  // ─────────────────────────────────────────────────────────────────────────
  const refreshOrderStatuses = async () => {
    if (!orders.length || !currentUser) return;
    setRefreshing(true);
    try {
      const cutoff = new Date(); cutoff.setHours(cutoff.getHours() - 6);
      const recent = orders.filter(o => o.date && new Date(o.date) >= cutoff);
      if (!recent.length) return;

      const updated = await Promise.all(recent.map(async order => {
        try {
          // Use the correct API based on how the order was placed
          const apiFn = order.provider === 'premium' ? fetchPremiumApi : fetchDefaultApi;
          const statusData = await apiFn({ action: 'status', order: order.orderId });
          const sd = statusData?.order && typeof statusData.order === 'object'
            ? statusData.order : statusData;

          if (sd?.status) {
            await updateOrderStatus(order.id, sd);
            return { ...order, status: sd.status, remains: sd.remains ?? order.remains,
              charge: sd.charge ?? order.charge, start_count: sd.start_count ?? order.start_count };
          }
        } catch { /* keep original */ }
        return order;
      }));

      const map = new Map(orders.map(o => [o.id, o]));
      updated.forEach(o => map.set(o.id, o));
      setOrders(Array.from(map.values()));
    } finally {
      setRefreshing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // INSUFFICIENT BALANCE CHECK
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (serviceDetails && quantity && currentUser) {
      const price = getPriceLkr(activeProvider, parseInt(quantity) || 0, serviceDetails.rate);
      setInsufficientBalance(price > parseFloat(userBalance.total_balance));
    }
  }, [serviceDetails, quantity, userBalance, currentUser, activeProvider]);

  // ─────────────────────────────────────────────────────────────────────────
  // SERVICE SELECTION SYNC
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedServiceId) { setServiceDetails(null); return; }
    const svc = services.find(s => s.service.toString() === selectedServiceId);
    setServiceDetails(svc || null);
    if (svc) setQuantity(svc.min.toString());
  }, [selectedServiceId, services]);

  // Reset service selection when provider tab switches manually
  const handleProviderSwitch = (key: ProviderKey) => {
    if (key === activeProvider) return;
    setActiveProvider(key);
    setSelectedService('');
    setSelectedServiceId('');
    setServiceDetails(null);
    setQuantity('');
    setServiceSearch('');
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SCROLL
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowHeader(!(y > lastScrollY && y > 80));
      setLastScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lastScrollY]);

  // Click outside dropdowns
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !(dropdownRef.current as any).contains(e.target)) setFilterOpen(false);
      if (dateDropdownRef.current && !(dateDropdownRef.current as any).contains(e.target)) setDateFilterOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // FILTERS
  // ─────────────────────────────────────────────────────────────────────────
  const statusFilters = ['All', 'Pending', 'Processing', 'In progress', 'Completed', 'Partial', 'Canceled', 'Refunded'];
  const dateFilters   = ['Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'This month', 'All time'];

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchSearch =
        order.orderId?.toString().includes(searchTerm) ||
        order.serviceId?.toString().includes(searchTerm) ||
        order.link?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.serviceName?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = activeStatus === 'All' ||
        order.status?.toLowerCase() === activeStatus.toLowerCase() ||
        order.status?.toLowerCase().includes(activeStatus.toLowerCase());

      let matchDate = true;
      if (dateRange !== 'All time' && order.date) {
        const d = new Date(order.date), now = new Date();
        if (dateRange === 'Today')       matchDate = d.toDateString() === now.toDateString();
        else if (dateRange === 'Yesterday') {
          const y = new Date(now); y.setDate(y.getDate() - 1);
          matchDate = d.toDateString() === y.toDateString();
        } else if (dateRange === 'Last 7 days')  { const p = new Date(now); p.setDate(p.getDate()-7);  matchDate = d >= p; }
        else if (dateRange === 'Last 30 days') { const p = new Date(now); p.setDate(p.getDate()-30); matchDate = d >= p; }
        else if (dateRange === 'This month')   matchDate = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return matchSearch && matchStatus && matchDate;
    }).sort((a, b) => (new Date(b.date||0).getTime()) - (new Date(a.date||0).getTime()));
  }, [orders, searchTerm, activeStatus, dateRange]);

  const visibleOrders = useMemo(() => filteredOrders.slice(0, visibleCount), [filteredOrders, visibleCount]);

  const filteredServices = useMemo(() =>
    services.filter(s =>
      s.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      s.service.toString().includes(serviceSearch) ||
      s.category?.toLowerCase().includes(serviceSearch.toLowerCase())
    ), [services, serviceSearch]);

  // ─────────────────────────────────────────────────────────────────────────
  // ORDER STATS
  // ─────────────────────────────────────────────────────────────────────────
  const orderStats = useMemo(() => {
    const total      = filteredOrders.length;
    const completed  = filteredOrders.filter(o => o.status?.toLowerCase().includes('completed') || o.status?.toLowerCase().includes('success')).length;
    const pending    = filteredOrders.filter(o => o.status?.toLowerCase().includes('pending')).length;
    const processing = filteredOrders.filter(o => o.status?.toLowerCase().includes('processing') || o.status?.toLowerCase().includes('progress')).length;
    const totalSpentLkr = filteredOrders.reduce((sum, o) => sum + (parseFloat(o.charge||0) || 0), 0);
    return { total, completed, pending, processing,
      totalSpentLkr: totalSpentLkr.toFixed(2),
      totalSpentUsd: convertLkrToUsd(totalSpentLkr, usdRate).toFixed(2) };
  }, [filteredOrders, usdRate]);

  // ─────────────────────────────────────────────────────────────────────────
  // PLACE ORDER
  // ─────────────────────────────────────────────────────────────────────────
  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser)                       { setOrderError('You must be logged in to place an order'); return; }
    if (!selectedServiceId || !link || !quantity) { setOrderError('Service, link, and quantity are required'); return; }

    const finalPrice = getPriceLkr(activeProvider, parseInt(quantity) || 0, serviceDetails?.rate || 0);

    if (finalPrice > parseFloat(userBalance.total_balance)) {
      setOrderError(`Insufficient balance. You need LKR ${finalPrice.toFixed(2)} but have LKR ${userBalance.total_balance}`);
      return;
    }

    setOrderLoading(true); setOrderError(''); setOrderSuccess(null);

    try {
      const params: Record<string, string> = { action: 'add', service: selectedServiceId, link, quantity };
      if (customComments) params.comments  = customComments;
      if (usernames)      params.usernames = usernames;

      // ── Call the correct API based on active provider ──────────────────
      const apiFn = activeProvider === 'premium' ? fetchPremiumApi : fetchDefaultApi;
      const data  = await apiFn(params);

      const orderId: number | undefined =
        typeof data?.order === 'object' ? data.order?.id : data?.order;

      if (data && orderId) {
        // Deduct wallet
        const deductRes = await fetch(`${WORKER_URL}/deduct-balance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.uid, amount: finalPrice,
            description: `Order #${orderId} - ${serviceDetails?.name || 'SMM Order'}` }),
        });
        const deductResult = await deductRes.json();
        if (!deductResult.success) throw new Error(deductResult.error || 'Failed to deduct from wallet.');

        // Save to Firestore — store provider so status refresh uses correct API
        await saveOrderToFirestore(currentUser.uid, {
          orderId,
          provider:    activeProvider,          // ← stored so status refresh knows which API
          serviceId:   selectedServiceId,
          serviceName: serviceDetails?.name || `Service #${selectedServiceId}`,
          link, quantity: parseInt(quantity),
          charge:  finalPrice.toFixed(2),       // already correct LKR with profit
          status:  'Pending',
          remains: parseInt(quantity),
          date:    new Date().toISOString(),
        });

        await fetchUserBalance(currentUser.uid);

        setOrderSuccess({ order: orderId, message: 'Order placed successfully!', price: finalPrice.toFixed(2) });

        // Reset form
        setSelectedService(''); setSelectedServiceId(''); setServiceDetails(null);
        setLink(''); setQuantity(''); setCustomComments(''); setUsernames('');
        setServiceSearch(''); setShowServiceDropdown(false);

        await loadUserOrders();
        setTimeout(() => { setActiveView('orders'); setOrderSuccess(null); }, 2000);

      } else if (data?.error) {
        setOrderError(data.error);
      } else {
        setOrderError('Failed to place order. Unknown response.');
      }
    } catch (err: any) {
      setOrderError(err.message || 'Order placement failed. Please try again.');
    } finally {
      setOrderLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // MISC HELPERS
  // ─────────────────────────────────────────────────────────────────────────
  const handleLoadMore = () => setVisibleCount(p => p + PAGE_SIZE);
  const scrollToTop = () => {
    scrollContainerRef?.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setShowHeader(true); setLastScrollY(0);
  };
  const copyToClipboard = (text: string) => navigator.clipboard.writeText(text.toString());

  const handleManualRefresh = async () => {
    const now = Date.now();
    if (now - lastRefresh < 15000) {
      const s = Math.ceil((15000 - (now - lastRefresh)) / 1000);
      setOrderError(`Please wait ${s}s before refreshing again`);
      setTimeout(() => setOrderError(''), 3000);
      return;
    }
    setLastRefresh(now); setRefreshing(true);
    try {
      await loadUserOrders();
      await refreshOrderStatuses();
      if (currentUser) await fetchUserBalance(currentUser.uid);
    } finally { setRefreshing(false); }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative animate-fade-in pb-32">
      <div ref={topRef} className="absolute top-0 left-0 w-0 h-0" />

      {/* ── Main Header ──────────────────────────────────────────────────── */}
      <div className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${
        showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'
      }`}>
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-5">

          {/* Title row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
                {activeView === 'orders' ? 'Orders Section' : 'New Mission'}
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[9px] mt-1.5 flex items-center gap-2">
                <Activity size={10} className="text-blue-500 animate-pulse" />
                {activeView === 'orders'
                  ? currentUser ? `${filteredOrders.length} Active Orders` : 'Sign in to view orders'
                  : `Deploy New Order · ${p.label} Provider`}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {currentUser && (
                <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl shadow-lg shadow-blue-600/20">
                  <Wallet size={14} />
                  <div className="flex flex-col">
                    <span className="text-[7px] font-black uppercase tracking-wider opacity-80">Balance</span>
                    <span className="text-xs font-black">LKR {userBalance.total_balance}</span>
                  </div>
                </div>
              )}

              <button onClick={() => { setActiveView('orders'); setOrderSuccess(null); setOrderError(''); }}
                className={`px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${
                  activeView === 'orders'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/30'
                    : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-blue-500'
                }`}>
                Orders
              </button>

              <button onClick={() => {
                if (!currentUser) { setOrderError('Please sign in to place an order'); return; }
                setActiveView('new'); setOrderSuccess(null); setOrderError('');
              }}
                className={`px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border flex items-center gap-2 ${
                  activeView === 'new'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/30'
                    : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-blue-500'
                }`}>
                <PlusCircle size={14} />
                New Order
              </button>

              {currentUser && activeView === 'orders' && (
                <button onClick={handleManualRefresh} disabled={loading || refreshing}
                  className="hidden md:flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95">
                  <RefreshCw size={14} className={(loading || refreshing) ? 'animate-spin' : ''} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Refresh</span>
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          {activeView === 'orders' && currentUser && (
            <div className="hidden md:grid grid-cols-4 gap-4 pt-2">
              <div className="bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 p-4">
                <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Total Orders</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white">{orderStats.total}</p>
              </div>
              <div className="bg-emerald-500/5 rounded-2xl border border-emerald-500/20 p-4">
                <p className="text-[8px] font-black uppercase text-emerald-500 tracking-widest">Completed</p>
                <p className="text-2xl font-black text-emerald-500">{orderStats.completed}</p>
              </div>
              <div className="bg-amber-500/5 rounded-2xl border border-amber-500/20 p-4">
                <p className="text-[8px] font-black uppercase text-amber-500 tracking-widest">In Progress</p>
                <p className="text-2xl font-black text-amber-500">{orderStats.processing + orderStats.pending}</p>
              </div>
              <div className="bg-blue-500/5 rounded-2xl border border-blue-500/20 p-4">
                <p className="text-[8px] font-black uppercase text-blue-500 tracking-widest">Total Spent</p>
                <p className="text-2xl font-black text-blue-500">LKR {orderStats.totalSpentLkr}</p>
                <p className="text-[8px] font-bold text-blue-400/70">≈ ${orderStats.totalSpentUsd}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Sticky Mini Header (orders view) ─────────────────────────────── */}
      {!showHeader && activeView === 'orders' && currentUser && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-2 md:gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500" size={16} />
              <input type="text" placeholder="Search orders..." value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setVisibleCount(20); }}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-bold text-xs focus:border-blue-600 outline-none transition-all" />
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {statusFilters.slice(0, 4).map(s => (
                <button key={s} onClick={() => { setActiveStatus(s); setVisibleCount(20); }}
                  className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest whitespace-nowrap border flex-shrink-0 transition-all ${
                    activeStatus === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5'
                  }`}>{s}</button>
              ))}
              <div className="flex items-center gap-1 bg-blue-600/10 px-3 py-1.5 rounded-lg md:hidden flex-shrink-0">
                <Wallet size={10} className="text-blue-600" />
                <span className="text-[8px] font-black text-blue-600">LKR {userBalance.total_balance}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Sticky Mini Header (new order view) ──────────────────────────── */}
      {!showHeader && activeView === 'new' && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <ShoppingCart size={16} className={p.accentText} />
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-white">
              New Order · {p.label} Provider
            </p>
            {currentUser && (
              <div className="ml-auto flex items-center gap-1 bg-blue-600/10 px-2 py-1 rounded-lg">
                <Wallet size={10} className="text-blue-600" />
                <span className="text-[7px] font-black text-blue-600">LKR {userBalance.total_balance}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div className="mt-1.5 pt-1.5">
        {!currentUser ? (
          <div className="max-w-3xl mx-auto py-20 text-center">
            <div className="bg-white dark:bg-white/5 rounded-[2.5rem] border border-slate-200 dark:border-white/10 p-12">
              <Activity size={48} className="mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Sign In Required</h3>
              <p className="text-sm text-slate-500 mb-6">Please sign in to view your orders and place new missions</p>
              <button className="px-8 py-4 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest">Sign In</button>
            </div>
          </div>

        ) : activeView === 'orders' ? (
          /* ──────────────── ORDERS VIEW ──────────────── */
          <>
            {/* Desktop table */}
            <div className="hidden md:block bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
              {/* Filter bar */}
              <div className="p-5 border-b border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative" ref={dropdownRef}>
                    <button onClick={() => setFilterOpen(!filterOpen)}
                      className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-blue-500 transition-all">
                      <Filter size={12} />{activeStatus}
                    </button>
                    {filterOpen && (
                      <div className="absolute z-50 mt-2 w-48 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                        {statusFilters.map(s => (
                          <button key={s} onClick={() => { setActiveStatus(s); setFilterOpen(false); setVisibleCount(20); }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${activeStatus === s ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={dateDropdownRef}>
                    <button onClick={() => setDateFilterOpen(!dateFilterOpen)}
                      className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-blue-500 transition-all">
                      <Calendar size={12} />{dateRange}
                    </button>
                    {dateFilterOpen && (
                      <div className="absolute z-50 mt-2 w-48 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                        {dateFilters.map(d => (
                          <button key={d} onClick={() => { setDateRange(d); setDateFilterOpen(false); setVisibleCount(20); }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${dateRange === d ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {refreshing && <span className="text-[9px] font-bold text-blue-500 flex items-center gap-1"><Loader2 size={10} className="animate-spin" />Updating...</span>}
                  <span className="text-[9px] font-bold text-slate-400">Showing {visibleOrders.length} of {filteredOrders.length}</span>
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2">
                    {['Order ID','Service','Provider','Link','Quantity','Charge','Status','Date','Remains'].map(h => (
                      <th key={h} className="px-6 py-5 text-[9px] font-black uppercase tracking-widest text-slate-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {loading ? (
                    <tr><td colSpan={9} className="py-24 text-center">
                      <Loader2 className="mx-auto animate-spin text-blue-600 mb-4" size={32} />
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.4em]">Loading Orders...</p>
                    </td></tr>
                  ) : visibleOrders.length > 0 ? visibleOrders.map((order: any) => {
                    const badge = getOrderStatusBadge(order.status || 'Pending');
                    const Icon  = badge.icon;
                    const isP   = order.provider === 'premium';
                    return (
                      <tr key={order.id} className="hover:bg-blue-600/5 transition-all group cursor-default">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-blue-600 text-xs">#{order.orderId}</span>
                            <button onClick={() => copyToClipboard(order.orderId)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <Copy size={12} className="text-slate-400 hover:text-blue-500" />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <p className="font-bold text-slate-900 dark:text-white text-xs">{order.serviceName}</p>
                          <p className="text-[8px] font-black text-slate-400 uppercase mt-0.5">ID: {order.serviceId}</p>
                        </td>
                        {/* Provider badge */}
                        <td className="px-6 py-5">
                          <span className={`text-[7px] font-black px-2 py-1 rounded-md border flex items-center gap-1 w-fit ${
                            isP ? 'bg-violet-500/10 text-violet-500 border-violet-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                          }`}>
                            {isP ? <Shield size={8}/> : <Globe size={8}/>}
                            {isP ? 'PREMIUM' : 'DEFAULT'}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          {order.link ? (
                            <a href={order.link} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-[10px] font-medium text-blue-600 hover:underline max-w-[120px] truncate">
                              <Link2 size={10} />{order.link.replace(/^https?:\/\//,'').substring(0,18)}...
                            </a>
                          ) : <span className="text-[9px] text-slate-400">—</span>}
                        </td>
                        <td className="px-6 py-5 font-bold text-slate-900 dark:text-white text-sm">{order.quantity?.toLocaleString()}</td>
                        <td className="px-6 py-5">
                          <div className="font-black text-slate-900 dark:text-white text-sm">LKR {parseFloat(order.charge||0).toFixed(2)}</div>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`${badge.color} border text-[8px] font-black px-2 py-1 rounded-md flex items-center gap-1 w-fit`}>
                            <Icon size={10} />{badge.text}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-[10px] font-medium text-slate-500">{order.date ? formatDate(order.date) : '—'}</td>
                        <td className="px-6 py-5 text-center font-bold text-slate-900 dark:text-white">{order.remains?.toLocaleString() || '0'}</td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={9} className="py-20 text-center">
                      <AlertCircle size={32} className="mx-auto text-slate-400 mb-3" />
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">No orders found</p>
                      <button onClick={() => setActiveView('new')} className="mt-4 px-5 py-3 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest inline-flex items-center gap-2">
                        <PlusCircle size={14} />Place First Order
                      </button>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile order cards */}
            <div className="md:hidden space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                <div className="relative" ref={dropdownRef}>
                  <button onClick={() => setFilterOpen(!filterOpen)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest whitespace-nowrap">
                    <Filter size={12}/>{activeStatus}
                  </button>
                  {filterOpen && (
                    <div className="absolute z-50 mt-2 w-40 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                      {statusFilters.map(s => (
                        <button key={s} onClick={() => { setActiveStatus(s); setFilterOpen(false); }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[9px] font-bold uppercase ${activeStatus === s ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300'}`}>{s}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative" ref={dateDropdownRef}>
                  <button onClick={() => setDateFilterOpen(!dateFilterOpen)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest whitespace-nowrap">
                    <Calendar size={12}/>{dateRange === 'All time' ? 'All' : dateRange}
                  </button>
                  {dateFilterOpen && (
                    <div className="absolute z-50 mt-2 w-40 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                      {dateFilters.map(d => (
                        <button key={d} onClick={() => { setDateRange(d); setDateFilterOpen(false); }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[9px] font-bold uppercase ${dateRange === d ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300'}`}>{d}</button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={handleManualRefresh} disabled={loading || refreshing}
                  className="p-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl">
                  <RefreshCw size={14} className={(loading || refreshing) ? 'animate-spin' : ''} />
                </button>
              </div>

              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500" size={16} />
                <input type="text" placeholder="Search orders..." value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setVisibleCount(20); }}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-9 pr-4 font-bold text-xs focus:border-blue-600 outline-none transition-all" />
              </div>

              {loading ? (
                <div className="py-16 text-center"><Loader2 className="mx-auto animate-spin text-blue-600" size={32} /></div>
              ) : visibleOrders.length > 0 ? visibleOrders.map((order: any) => {
                const badge = getOrderStatusBadge(order.status || 'Pending');
                const Icon  = badge.icon;
                const isP   = order.provider === 'premium';
                return (
                  <div key={order.id} className="bg-white dark:bg-white/5 p-5 rounded-[1.8rem] border border-slate-200 dark:border-white/10 shadow-sm">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[9px] font-black text-blue-500 uppercase bg-blue-500/10 px-2 py-1 rounded-md">#{order.orderId}</span>
                        <span className={`text-[7px] font-black px-2 py-1 rounded-md border flex items-center gap-1 ${isP ? 'bg-violet-500/10 text-violet-500 border-violet-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
                          {isP ? <Shield size={8}/> : <Globe size={8}/>}{isP ? 'PREMIUM' : 'DEFAULT'}
                        </span>
                        <span className={`${badge.color} border text-[8px] font-black px-2 py-1 rounded-md flex items-center gap-1`}>
                          <Icon size={10}/>{badge.text}
                        </span>
                      </div>
                      <button onClick={() => copyToClipboard(order.orderId)} className="p-2 text-slate-500 hover:text-blue-600">
                        <Copy size={14} />
                      </button>
                    </div>
                    <h4 className="font-black text-slate-900 dark:text-white text-sm mb-2">{order.serviceName}</h4>
                    {order.link && (
                      <a href={order.link} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[10px] font-medium text-blue-600 mb-3 truncate">
                        <Link2 size={10}/>{order.link.substring(0,40)}...
                      </a>
                    )}
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-white/5">
                      <div><p className="text-[8px] font-black text-slate-400 uppercase">Quantity</p><p className="text-sm font-black text-slate-900 dark:text-white">{order.quantity?.toLocaleString()}</p></div>
                      <div><p className="text-[8px] font-black text-slate-400 uppercase">Charge</p><p className="text-sm font-black text-blue-600">LKR {parseFloat(order.charge||0).toFixed(2)}</p></div>
                      <div><p className="text-[8px] font-black text-slate-400 uppercase">Date</p><p className="text-[9px] font-medium text-slate-500">{order.date ? formatDate(order.date) : '—'}</p></div>
                      <div><p className="text-[8px] font-black text-slate-400 uppercase">Remains</p><p className="text-[9px] font-medium text-slate-500">{order.remains?.toLocaleString()||'0'}</p></div>
                    </div>
                  </div>
                );
              }) : (
                <div className="py-16 text-center bg-white dark:bg-white/5 rounded-[2rem] border border-slate-200 dark:border-white/10">
                  <AlertCircle size={32} className="mx-auto text-slate-400 mb-3" />
                  <p className="text-[10px] font-black uppercase text-slate-400">No orders found</p>
                  <button onClick={() => setActiveView('new')} className="mt-4 px-5 py-3 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase inline-flex items-center gap-2">
                    <PlusCircle size={14}/>Place Order
                  </button>
                </div>
              )}
              {!loading && filteredOrders.length > visibleCount && (
                <button onClick={handleLoadMore} className="w-full py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl font-black text-xs text-slate-900 dark:text-white flex items-center justify-center gap-2">
                  Load More <ArrowRight size={14}/>
                </button>
              )}
            </div>

            {/* Desktop load more */}
            {!loading && filteredOrders.length > visibleCount && (
              <div className="hidden md:flex flex-col items-center gap-6 mt-12 mb-10">
                <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${(visibleCount/filteredOrders.length)*100}%` }} />
                </div>
                <button onClick={handleLoadMore}
                  className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-xs text-slate-900 dark:text-white hover:border-blue-500 hover:text-blue-500 transition-all shadow-xl active:scale-95">
                  Load More Orders <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform"/>
                </button>
              </div>
            )}
          </>

        ) : (
          /* ──────────────── NEW ORDER FORM ──────────────── */
          <div className="max-w-3xl mx-auto">

            {/* Success */}
            {orderSuccess && (
              <div className="mb-6 p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <CheckCircle size={20} className="text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-emerald-500">Order Placed Successfully!</p>
                    <p className="text-[10px] font-bold text-emerald-600/70">Order ID: #{orderSuccess.order}</p>
                    <p className="text-[8px] font-bold text-emerald-600/50">Charged: LKR {orderSuccess.price}</p>
                  </div>
                </div>
                <button onClick={() => { setActiveView('orders'); setOrderSuccess(null); }}
                  className="px-4 py-2 bg-emerald-500/20 rounded-xl text-[9px] font-black uppercase text-emerald-500">
                  View Orders
                </button>
              </div>
            )}

            {/* Errors */}
            {orderError && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3">
                <XCircle size={16} className="text-red-500" />
                <p className="text-[10px] font-bold text-red-500">{orderError}</p>
              </div>
            )}

            {insufficientBalance && serviceDetails && quantity && !orderError && (
              <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-3">
                <AlertCircle size={16} className="text-amber-500" />
                <p className="text-[9px] font-bold text-amber-500">
                  ⚠️ Insufficient funds. You need LKR {getPriceLkr(activeProvider, parseInt(quantity)||0, serviceDetails.rate).toFixed(2)} but have LKR {userBalance.total_balance}
                </p>
              </div>
            )}

            <div className="bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm">
              {/* Form header */}
              <div className="p-6 md:p-8 border-b border-slate-200 dark:border-white/5">
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tighter flex items-center gap-3">
                  <ShoppingCart size={24} className={p.accentText} />
                  Deploy New Order
                </h2>
                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                  Fill the form below to start your mission
                </p>

                {/* ── Provider toggle ────────────────────────────────────── */}
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mr-1">Provider:</span>
                  {(Object.keys(PROVIDERS) as ProviderKey[]).map(key => {
                    const Icon = PROVIDERS[key].icon;
                    return (
                      <button key={key} type="button" onClick={() => handleProviderSwitch(key)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 ${
                          activeProvider === key ? PROVIDERS[key].activeClass : PROVIDERS[key].inactiveClass
                        }`}>
                        <Icon size={12}/>{PROVIDERS[key].label}
                        {activeProvider === key && <span className="w-1.5 h-1.5 rounded-full bg-white/70 ml-0.5"/>}
                      </button>
                    );
                  })}
                  {activeProvider === 'premium' && (
                    <span className="text-[8px] font-black text-violet-500 bg-violet-500/10 border border-violet-500/20 px-2 py-1 rounded-lg ml-1">
                      Non-drop · Guaranteed
                    </span>
                  )}
                </div>
              </div>

              <form onSubmit={placeOrder} className="p-6 md:p-8 space-y-6">
                {/* Service selection */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <Hash size={12}/>Select Service <span className="text-red-500">*</span>
                    <span className={`ml-auto text-[8px] px-2 py-0.5 rounded-md border ${activeProvider === 'premium' ? 'bg-violet-500/10 text-violet-500 border-violet-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
                      {p.label}
                    </span>
                  </label>

                  <div className="relative">
                    <button type="button" onClick={() => setShowServiceDropdown(!showServiceDropdown)} disabled={navigationLoading}
                      className={`w-full bg-white dark:bg-white/5 border rounded-xl p-4 text-left flex justify-between items-center transition-all disabled:opacity-70 ${
                        activeProvider === 'premium' ? 'border-slate-200 dark:border-white/10 hover:border-violet-400' : 'border-slate-200 dark:border-white/10 hover:border-blue-500'
                      }`}>
                      <div>
                        {navigationLoading ? (
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"/>
                            <p className="text-sm font-medium text-slate-400">Loading service details...</p>
                          </div>
                        ) : serviceDetails ? (
                          <div>
                            <p className="font-black text-slate-900 dark:text-white text-sm">{serviceDetails.name}</p>
                            <p className="text-[8px] font-bold text-slate-500 mt-0.5">
                              ID: {serviceDetails.service} | Min: {serviceDetails.min?.toLocaleString()} | Max: {serviceDetails.max?.toLocaleString()}
                            </p>
                            <span className={`text-[9px] font-black mt-1 inline-block ${p.accentText}`}>
                              LKR {getRateLkr(activeProvider, serviceDetails.rate).toFixed(2)}/1k
                            </span>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">Choose a service to deploy</p>
                        )}
                      </div>
                      {!navigationLoading && <ChevronUp size={16} className={`transform transition-transform ${showServiceDropdown ? 'rotate-180' : ''}`}/>}
                    </button>

                    {showServiceDropdown && !navigationLoading && (
                      <div className="absolute z-50 mt-2 w-full bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-3 max-h-96 overflow-y-auto">
                        <div className="mb-3 relative">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                          <input type="text" placeholder={`Search ${p.label} services...`} value={serviceSearch}
                            onChange={e => setServiceSearch(e.target.value)}
                            className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg py-2.5 pl-9 pr-4 text-xs focus:border-blue-600 outline-none"
                            autoFocus/>
                        </div>
                        <div className="space-y-1 max-h-60 overflow-y-auto">
                          {loadingServices ? (
                            <div className="py-8 text-center"><Loader2 size={20} className="mx-auto animate-spin text-blue-600"/></div>
                          ) : filteredServices.length > 0 ? (
                            <>
                              {filteredServices.slice(0, visibleCount).map(svc => (
                                <button key={svc.service} type="button"
                                  onClick={() => { setSelectedService(svc.name); setSelectedServiceId(svc.service.toString()); setServiceSearch(''); setShowServiceDropdown(false); setVisibleCount(20); }}
                                  className="w-full text-left px-3 py-3 rounded-lg hover:bg-blue-600/10 transition-all">
                                  <p className="font-bold text-slate-900 dark:text-white text-xs">{svc.name}</p>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded ${activeProvider === 'premium' ? 'bg-violet-500/10 text-violet-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                      ID: {svc.service}
                                    </span>
                                    <span className={`text-[8px] font-black ${p.accentText}`}>
                                      LKR {getRateLkr(activeProvider, svc.rate).toFixed(2)}/1k
                                    </span>
                                    <span className="text-[8px] font-bold text-slate-500">{svc.min}–{svc.max}</span>
                                  </div>
                                </button>
                              ))}
                              {filteredServices.length > visibleCount && (
                                <button onClick={() => setVisibleCount(p => p + 20)}
                                  className="w-full mt-2 py-2.5 bg-slate-100 dark:bg-white/5 rounded-lg text-[9px] font-black uppercase text-blue-600 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center gap-2 border border-slate-200 dark:border-white/10">
                                  Load More <ArrowRight size={12}/>
                                </button>
                              )}
                              <div className="text-[7px] font-bold text-slate-400 text-center pt-2">
                                Showing {Math.min(visibleCount, filteredServices.length)} of {filteredServices.length}
                              </div>
                            </>
                          ) : (
                            <p className="py-4 text-center text-[10px] text-slate-500">No services found</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Link */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <Link2 size={12}/>Link / Username <span className="text-red-500">*</span>
                  </label>
                  <input type="text" value={link} onChange={e => setLink(e.target.value)}
                    placeholder="Enter profile URL or username"
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 font-bold text-sm focus:border-blue-600 outline-none transition-all" required/>
                </div>

                {/* Quantity */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <DollarSign size={12}/>Quantity <span className="text-red-500">*</span>
                  </label>
                  <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)}
                    placeholder={serviceDetails ? `Min: ${serviceDetails.min} - Max: ${serviceDetails.max}` : 'Enter quantity'}
                    min={serviceDetails?.min || 10} max={serviceDetails?.max || 1000000}
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 font-bold text-sm focus:border-blue-600 outline-none transition-all" required/>

                  {serviceDetails && quantity && (
                    <div className={`mt-2 p-3 rounded-xl border ${p.accentBg} ${p.accentBorder}`}>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black uppercase text-slate-500">Total Price:</span>
                        <span className={`text-lg font-black ${p.accentText}`}>
                          LKR {getPriceLkr(activeProvider, parseInt(quantity)||0, serviceDetails.rate).toFixed(2)}
                        </span>
                      </div>
                      {activeProvider === 'premium' && (
                        <p className="text-[7px] text-violet-400/70 mt-1 text-right">Rate includes quality premium</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Custom comments */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-500">Custom Comments (Optional)</label>
                  <textarea value={customComments} onChange={e => setCustomComments(e.target.value)}
                    placeholder="Enter custom comments" rows={3}
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 font-bold text-sm focus:border-blue-600 outline-none transition-all resize-none"/>
                </div>

                {/* Usernames */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-500">Usernames (Optional)</label>
                  <textarea value={usernames} onChange={e => setUsernames(e.target.value)}
                    placeholder="Enter usernames" rows={3}
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl p-4 font-bold text-sm focus:border-blue-600 outline-none transition-all resize-none"/>
                </div>

                {/* Balance */}
                <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-xl flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase text-slate-500 flex items-center gap-2"><Wallet size={12}/>Your Balance:</span>
                  <div className="text-right">
                    <span className="text-sm font-black text-slate-900 dark:text-white">LKR {userBalance.total_balance}</span>
                    <p className="text-[7px] font-bold text-slate-400">≈ ${convertLkrToUsd(parseFloat(userBalance.total_balance), usdRate).toFixed(2)} USD</p>
                  </div>
                </div>

                {/* Submit */}
                <div className="flex flex-col md:flex-row gap-3 pt-4">
                  <button type="submit"
                    disabled={orderLoading || !selectedServiceId || !link || !quantity || !currentUser || insufficientBalance}
                    className={`flex-1 text-white p-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${p.accentButton}`}>
                    {orderLoading ? <><Loader2 size={16} className="animate-spin"/>Processing...</>
                      : insufficientBalance ? <><AlertCircle size={16}/>Insufficient Funds</>
                      : <><Send size={16}/>Place Order</>}
                  </button>
                  <button type="button" onClick={() => setActiveView('orders')}
                    className="px-6 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl font-black text-xs uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:border-slate-400 transition-all">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Scroll to top */}
      <button onClick={scrollToTop}
        className="fixed bottom-24 right-6 md:right-10 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-blue-600 shadow-2xl border border-slate-200 dark:border-white/10 z-50 md:hidden active:scale-90 transition-transform hover:bg-blue-600 hover:text-white">
        <ChevronUp size={24}/>
      </button>

      {/* Error state */}
      {error && !loading && activeView === 'orders' && currentUser && (
        <div className="py-20 text-center">
          <div className="bg-red-500/10 text-red-500 p-8 rounded-[2rem] border border-red-500/20 max-w-sm mx-auto inline-block">
            <Zap size={24} className="mx-auto mb-3"/>
            <p className="text-[10px] font-black uppercase tracking-widest">{error}</p>
            <button onClick={handleManualRefresh} className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-[9px] font-black uppercase">Force Re-Entry</button>
          </div>
        </div>
      )}
    </div>
  );
}
