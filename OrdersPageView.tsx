import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, Loader2, RefreshCw, PlusCircle, Activity, Zap, ArrowRight,
  ChevronUp, Clock, CheckCircle, XCircle, AlertCircle, Filter,
  Calendar, ShoppingCart, Link2, DollarSign, Hash, Send, Copy, Wallet,
  Shield, Globe, MessageCircle
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { orderService } from './src/services/orderService';

// ─── Env vars ─────────────────────────────────────────────────────────────────
const EXCHANGE_API    = import.meta.env.VITE_EXCHANGE_API;
const WORKER_URL      = import.meta.env.VITE_WORKER_URL;
const SERVICES_WORKER = import.meta.env.VITE_SERVICES_WORKER_URL
                     || 'https://smm-services-cache.sitewasd2026.workers.dev';
const SMM_PROXY_URL = 'https://api.dzd-marketing.site/api/proxy';
const SIX_HOURS_IN_MS = 6 * 60 * 60 * 1000;

// ─── Provider config ──────────────────────────────────────────────────────────
type ProviderKey = 'premium';

const PROVIDERS: Record<ProviderKey, {
  label: string; icon: any;
  activeClass: string; inactiveClass: string;
  accentText: string; accentBg: string; accentBorder: string; accentButton: string;
}> = {
  premium: {
    label: 'Premium', icon: Shield,
    activeClass: 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/25',
    inactiveClass: 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10 hover:border-violet-400 hover:text-violet-500',
    accentText: 'text-violet-600', accentBg: 'bg-violet-600/5', accentBorder: 'border-violet-600/20',
    accentButton: 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/20',
  },
};

// ─── API helpers ──────────────────────────────────────────────────────────────
const callProxy = async (provider: ProviderKey, params: Record<string, string>) => {
  const res = await fetch(SMM_PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, ...params }),
  });
  if (!res.ok) throw new Error(`Proxy error: ${res.status}`);
  return res.json();
};
const fetchPremiumApi = (params: Record<string, string>) => callProxy('premium', params);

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
const getRateLkr = (rate: any): number => {
  const r = parseRate(rate);
  return r;
};
const getPriceLkr = (qty: number, rate: any): number =>
  (qty / 1000) * getRateLkr(rate);
const convertLkrToUsd = (lkr: number, rate: number) => lkr / rate;

// ✅ Updated: Added QUEUED status
const getOrderStatusBadge = (status: string) => {
  const lower = status?.toLowerCase() || '';
  if (lower.includes('completed') || lower.includes('done') || lower.includes('success'))
    return { text: 'COMPLETED', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20', icon: CheckCircle };
  if (lower.includes('processing') || lower.includes('in progress'))
    return { text: 'PROCESSING', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20', icon: Clock };
  if (lower.includes('pending') || lower.includes('waiting'))
    return { text: 'PENDING', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20', icon: AlertCircle };
  if (lower.includes('queued'))
    return { text: 'QUEUED', color: 'bg-purple-500/10 text-purple-600 border-purple-500/20', icon: Clock };
  if (lower.includes('cancel') || lower.includes('failed') || lower.includes('error'))
    return { text: 'CANCELED', color: 'bg-red-500/10 text-red-600 border-red-500/20', icon: XCircle };
  if (lower.includes('partial'))
    return { text: 'PARTIAL', color: 'bg-orange-500/10 text-orange-600 border-orange-500/20', icon: AlertCircle };
  if (lower.includes('refund'))
    return { text: 'REFUNDED', color: 'bg-purple-500/10 text-purple-600 border-purple-500/20', icon: XCircle };
  return { text: status?.toUpperCase() || 'UNKNOWN', color: 'bg-slate-500/10 text-slate-600 border-slate-500/20', icon: AlertCircle };
};

const formatDate = (d: string) =>
  new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d));

// ─── Reusable label component ─────────────────────────────────────────────────
const FieldLabel = ({ icon: Icon, children, required, badge }: any) => (
  <label className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
    {Icon && <Icon size={13} className="shrink-0" />}
    {children}
    {required && <span className="text-red-500">*</span>}
    {badge && (
      <span className="ml-auto text-[10px] font-black px-2 py-0.5 rounded-md border bg-blue-500/10 text-blue-600 border-blue-500/20">
        {badge}
      </span>
    )}
  </label>
);

// ─── Component ────────────────────────────────────────────────────────────────
export default function OrdersPageView({ scrollContainerRef }: any) {
  const location = useLocation();
  const navigate  = useNavigate();

  const dropdownRef     = useRef(null);
  const dateDropdownRef = useRef(null);
  const topRef          = useRef<HTMLDivElement>(null);

  const [currentUser,        setCurrentUser]        = useState<any>(null);
  const [activeProvider,     setActiveProvider]     = useState<ProviderKey>('premium');
  const [activeView,         setActiveView]         = useState<'orders' | 'new'>('orders');
  const [filterOpen,         setFilterOpen]         = useState(false);
  const [dateFilterOpen,     setDateFilterOpen]     = useState(false);
  const [searchTerm,         setSearchTerm]         = useState('');
  // ✅ Added 'Queued' to status filters
  const [activeStatus,       setActiveStatus]       = useState('All');
  const [showHeader,         setShowHeader]         = useState(true);
  const [lastScrollY,        setLastScrollY]        = useState(0);
  const [dateRange,          setDateRange]          = useState('Last 30 days');
  const [orders,             setOrders]             = useState<any[]>([]);
  const [premiumServices,    setPremiumServices]    = useState<any[]>([]);
  const [loadingServices,    setLoadingServices]    = useState(false);
  const [loading,            setLoading]            = useState(false);
  const [error,              setError]              = useState('');
  const [visibleCount,       setVisibleCount]       = useState(20);
  const [refreshing,         setRefreshing]         = useState(false);
  const [selectedService,    setSelectedService]    = useState('');
  const [selectedServiceId,  setSelectedServiceId]  = useState('');
  const [serviceDetails,     setServiceDetails]     = useState<any>(null);
  const [link,               setLink]               = useState('');
  const [quantity,           setQuantity]           = useState('');
  const [customComments,     setCustomComments]     = useState('');
  const [usernames,          setUsernames]          = useState('');
  const [orderLoading,       setOrderLoading]       = useState(false);
  const [orderSuccess,       setOrderSuccess]       = useState<any>(null);
  const [orderError,         setOrderError]         = useState('');
  const [serviceSearch,      setServiceSearch]      = useState('');
  const [showServiceDropdown,setShowServiceDropdown]= useState(false);
  const [navigationLoading,  setNavigationLoading]  = useState(false);
  const [userBalance,        setUserBalance]        = useState({ total_balance: '0.00', pending_balance: '0.00' });
  const [insufficientBalance,setInsufficientBalance]= useState(false);
  const [usdRate,            setUsdRate]            = useState(310);
  const [lastRefresh,        setLastRefresh]        = useState(0);

  const PAGE_SIZE = 30;
  const services = premiumServices;
  const p = PROVIDERS['premium'];

  // ── Exchange rate ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchRate = async () => {
      try {
        const res  = await fetch(EXCHANGE_API);
        const data = await res.json();
        if (data.result === 'success') setUsdRate(data.conversion_rates.LKR);
      } catch { /* keep default */ }
    };
    fetchRate();
    const id = setInterval(fetchRate, SIX_HOURS_IN_MS);
    return () => clearInterval(id);
  }, []);

  // ── Wallet ────────────────────────────────────────────────────────────────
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

  // ── Auth ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      try {
        const userData = JSON.parse(storedUser);
        setCurrentUser(userData);
        fetchUserBalance(userData.uid);
      } catch (error) {
        console.error('Error parsing user data:', error);
        setCurrentUser(null);
        setOrders([]);
      }
    } else {
      setCurrentUser(null);
      setOrders([]);
    }
  }, []);

  // ── Navigation state ──────────────────────────────────────────────────────
  useEffect(() => {
    const state = location.state as any;
    if (!state?.selectedService) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setNavigationLoading(true);
    setActiveView('new');
    const incomingProvider: ProviderKey = 'premium';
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

  // ── Load services ─────────────────────────────────────────────────────────
  const loadPremiumServices = async () => {
    try { const data = await fetchPremiumServicesFromWorker(); if (Array.isArray(data)) setPremiumServices(data); } catch { /* silent */ }
  };
  useEffect(() => {
    setLoadingServices(true);
    loadPremiumServices().finally(() => setLoadingServices(false));
  }, []);

  // ── Load orders ───────────────────────────────────────────────────────────
  const loadUserOrders = async (): Promise<any[]> => {
    if (!currentUser) { setOrders([]); return []; }
    setLoading(true); setError('');
    try {
      const userOrders = await orderService.getUserOrders(currentUser.uid);
      setOrders(userOrders);
      return userOrders;
    } catch (error) {
      setError('Failed to load your orders. Please try again.');
      return [];
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { if (currentUser && activeView === 'orders') loadUserOrders(); }, [currentUser, activeView]);

  // ── Terminal status check ──────────────────────────────────────────────────
  const isTerminalStatus = (status: string) => {
    const s = status?.toLowerCase() || '';
    return s.includes('completed') || s.includes('success') || s.includes('done') ||
           s.includes('cancel') || s.includes('refund') || s.includes('error') || s.includes('failed');
  };

  // ── Refund helper ─────────────────────────────────────────────────────────
  const processRefund = async (order: any, newStatus: string, apiRemains: number | undefined) => {
    try {
      const s = newStatus.toLowerCase();
      const isCanceled = s.includes('cancel') || s.includes('failed') || s.includes('error');
      const isPartial  = s.includes('partial');
      if (!isCanceled && !isPartial) return;

      const originalCharge = parseFloat(order.charge || 0);
      let refundAmount = 0;

      if (isCanceled) {
        refundAmount = originalCharge;
      } else if (isPartial && apiRemains !== undefined && order.quantity > 0) {
        const refundRatio = Math.min(apiRemains / order.quantity, 1);
        refundAmount = parseFloat((originalCharge * refundRatio).toFixed(2));
      }

      if (refundAmount <= 0) return;
      if (order.refundedAmount && parseFloat(order.refundedAmount) > 0) return;

      const refundRes = await fetch(`${WORKER_URL}/add-balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          amount: refundAmount,
          description: `Refund for Order #${order.orderId} (${isCanceled ? 'Canceled' : 'Partial'})`,
        }),
      });
      const refundResult = await refundRes.json();
      if (refundResult.success) {
        await orderService.updateOrderStatus(order.orderId, { refundedAmount: refundAmount.toFixed(2) });
        await fetchUserBalance(currentUser.uid);
      }
    } catch { /* silent */ }
  };

  // ── Refresh statuses ──────────────────────────────────────────────────────
  const refreshOrderStatuses = async (silent = false, ordersSnapshot: any[] = orders) => {
    if (!ordersSnapshot.length || !currentUser) return;
    if (!silent) setRefreshing(true);
    try {
      const now = Date.now();
      const pollable = ordersSnapshot.filter(o => {
        if (isTerminalStatus(o.status || '')) return false;
        const createdAt = new Date(o.created_at || o.date || 0).getTime();
        if (now - createdAt < 60000) return false;
        return true;
      });
      
      if (!pollable.length) {
        console.log('No orders need status update');
        return;
      }

      console.log(`Checking status for ${pollable.length} active orders...`);

      const updated = await Promise.all(pollable.map(async order => {
        try {
          const apiFn = fetchPremiumApi;
          const response = await apiFn({ action: 'status', order: String(order.orderId) });
          
          let orderData: any = null;
          orderData = response;
          
          if (orderData?.status) {
            const prevStatus = order.status?.toLowerCase() || '';
            const nextStatus = orderData.status?.toLowerCase() || '';
            const statusChanged = prevStatus !== nextStatus;

            const updateData: any = { status: orderData.status };
            
            if (orderData.remains !== undefined) {
              updateData.remains = parseInt(orderData.remains) || orderData.remains;
            }
            if (orderData.start_count !== undefined) {
              updateData.start_count = orderData.start_count;
            }

            await orderService.updateOrderStatus(order.orderId, updateData);

            if (statusChanged && (nextStatus.includes('cancel') || nextStatus.includes('partial') || nextStatus.includes('failed'))) {
              await processRefund(order, orderData.status, 
                orderData.remains !== undefined ? parseInt(orderData.remains) : undefined);
            }

            return { ...order, ...updateData };
          }
          
          console.warn(`No status field in response for order ${order.orderId}:`, orderData);
          return order;
          
        } catch (err) {
          console.error(`Failed to fetch status for order ${order.orderId}:`, err);
          return order;
        }
      }));

      const map = new Map(ordersSnapshot.map(o => [o.orderId, o]));
      updated.forEach(o => map.set(o.orderId, o));
      setOrders(Array.from(map.values()));
      
    } catch (err) {
      console.error('Refresh statuses error:', err);
      if (!silent) setError('Failed to refresh order statuses');
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  // ── Auto-poll every 5 minutes ────────────────────────────────────────────
  const ordersRef = useRef<any[]>(orders);
  useEffect(() => { ordersRef.current = orders; }, [orders]);

  useEffect(() => {
    if (!currentUser || activeView !== 'orders') return;
    const runPoll = () => refreshOrderStatuses(true, ordersRef.current);
    runPoll();
    const interval = setInterval(runPoll, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [currentUser, activeView]);

  // ── Balance check ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (serviceDetails && currentUser) {
      let price = 0;
      if (isCustomCommentsService()) {
        const commentsArray = customComments.split('\n').filter(c => c.trim() !== '');
        const qty = commentsArray.length;
        price = getPriceLkr(qty, serviceDetails.rate);
      } else if (quantity) {
        price = getPriceLkr(parseInt(quantity) || 0, serviceDetails.rate);
      }
      setInsufficientBalance(price > parseFloat(userBalance.total_balance));
    }
  }, [serviceDetails, quantity, customComments, userBalance, currentUser]);

  // ── Service sync ──────────────────────────────────────────────────────────
  const isCustomCommentsService = () => {
    if (!serviceDetails) return false;
    return serviceDetails.type === 'Custom Comments' || 
           serviceDetails.name?.toLowerCase().includes('comment') ||
           serviceDetails.category?.toLowerCase().includes('comment');
  };

  useEffect(() => {
    if (!selectedServiceId) { setServiceDetails(null); return; }
    const svc = services.find(s => s.service.toString() === selectedServiceId);
    setServiceDetails(svc || null);
    if (svc) {
      if (isCustomCommentsService()) {
        setQuantity('');
      } else {
        setQuantity(svc.min.toString());
      }
    }
  }, [selectedServiceId, services]);

  const handleProviderSwitch = (key: ProviderKey) => {
    // Only premium provider, no switching needed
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

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !(dropdownRef.current as any).contains(e.target)) setFilterOpen(false);
      if (dateDropdownRef.current && !(dateDropdownRef.current as any).contains(e.target)) setDateFilterOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Filters ───────────────────────────────────────────────────────────────
  // ✅ Added 'Queued' to status filters
  const statusFilters = ['All', 'Pending', 'Processing', 'In progress', 'Completed', 'Queued', 'Partial', 'Canceled', 'Refunded'];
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
      if (dateRange !== 'All time' && order.created_at) {
        const d = new Date(order.created_at), now = new Date();
        if (dateRange === 'Today') matchDate = d.toDateString() === now.toDateString();
        else if (dateRange === 'Yesterday') { const y = new Date(now); y.setDate(y.getDate()-1); matchDate = d.toDateString() === y.toDateString(); }
        else if (dateRange === 'Last 7 days')  { const pp = new Date(now); pp.setDate(pp.getDate()-7);  matchDate = d >= pp; }
        else if (dateRange === 'Last 30 days') { const pp = new Date(now); pp.setDate(pp.getDate()-30); matchDate = d >= pp; }
        else if (dateRange === 'This month') matchDate = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return matchSearch && matchStatus && matchDate;
    }).sort((a, b) => (new Date(b.created_at||0).getTime()) - (new Date(a.created_at||0).getTime()));
  }, [orders, searchTerm, activeStatus, dateRange]);

  const visibleOrders = useMemo(() => filteredOrders.slice(0, visibleCount), [filteredOrders, visibleCount]);

  const filteredServices = useMemo(() =>
    services.filter(s =>
      s.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      s.service.toString().includes(serviceSearch) ||
      s.category?.toLowerCase().includes(serviceSearch.toLowerCase())
    ), [services, serviceSearch]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  // ✅ Added queued count to stats
  const orderStats = useMemo(() => {
    const total      = filteredOrders.length;
    const completed  = filteredOrders.filter(o => o.status?.toLowerCase().includes('completed') || o.status?.toLowerCase().includes('success')).length;
    const pending    = filteredOrders.filter(o => o.status?.toLowerCase().includes('pending')).length;
    const processing = filteredOrders.filter(o => o.status?.toLowerCase().includes('processing') || o.status?.toLowerCase().includes('progress')).length;
    const queued     = filteredOrders.filter(o => o.status?.toLowerCase().includes('queued')).length;
    const totalSpentLkr = filteredOrders.reduce((sum, o) => sum + (parseFloat(o.charge||0) || 0), 0);
    return { total, completed, pending, processing, queued,
      totalSpentLkr: totalSpentLkr.toFixed(2),
      totalSpentUsd: convertLkrToUsd(totalSpentLkr, usdRate).toFixed(2) };
  }, [filteredOrders, usdRate]);

  // ── Place order ───────────────────────────────────────────────────────────
  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) { setOrderError('You must be logged in to place an order'); return; }
    if (!selectedServiceId || !link) { setOrderError('Service and link are required'); return; }
    
    const isCustomComments = isCustomCommentsService();
    
    let finalQuantity = 0;
    let finalPrice = 0;
    
    if (isCustomComments) {
      const commentsArray = customComments.split('\n').filter(c => c.trim() !== '');
      finalQuantity = commentsArray.length;
      if (finalQuantity === 0) {
        setOrderError('Please enter at least one comment');
        return;
      }
      finalPrice = getPriceLkr(finalQuantity, serviceDetails?.rate || 0);
    } else {
      if (!quantity) {
        setOrderError('Quantity is required');
        return;
      }
      finalQuantity = parseInt(quantity) || 0;
      if (finalQuantity < 1) {
        setOrderError('Quantity must be at least 1');
        return;
      }
      finalPrice = getPriceLkr(finalQuantity, serviceDetails?.rate || 0);
    }
    
    if (finalPrice > parseFloat(userBalance.total_balance)) {
      setOrderError(`Insufficient balance. You need LKR ${finalPrice.toFixed(2)} but have LKR ${userBalance.total_balance}`);
      return;
    }
    
    setOrderLoading(true); setOrderError(''); setOrderSuccess(null);
    try {
      const params: Record<string, string> = { 
        action: 'add', 
        service: selectedServiceId, 
        link, 
        quantity: finalQuantity.toString() 
      };
      if (isCustomComments) {
        params.comments = customComments;
      }
      if (usernames) params.usernames = usernames;
      
      const apiFn = fetchPremiumApi;
      const data  = await apiFn(params);
      const orderId: number | undefined = typeof data?.order === 'object' ? data.order?.id : data?.order;
      
      if (data && orderId) {
        const deductRes = await fetch(`${WORKER_URL}/deduct-balance`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.uid, amount: finalPrice,
            description: `Order #${orderId} - ${serviceDetails?.name || 'SMM Order'}` }),
        });
        const deductResult = await deductRes.json();
        if (!deductResult.success) throw new Error(deductResult.error || 'Failed to deduct from wallet.');
        
        // ✅ Check if order is queued
        const orderStatus = data.status || 'Pending';
        const isQueued = orderStatus === 'queued' || data.message?.includes('queued');
        const saveStatus = isQueued ? 'Queued' : 'Pending';
        
        await orderService.saveOrderToMySQL(currentUser.uid, {
          orderId, provider: 'premium', serviceId: selectedServiceId,
          serviceName: serviceDetails?.name || `Service #${selectedServiceId}`,
          link, quantity: finalQuantity, charge: finalPrice.toFixed(2),
          status: saveStatus, remains: finalQuantity, currency: 'LKR'
        });
        await fetchUserBalance(currentUser.uid);
        
        setOrderSuccess({ 
          order: orderId, 
          message: isQueued 
            ? 'Order queued! Will be processed when provider balance is available.' 
            : 'Order placed successfully!', 
          price: finalPrice.toFixed(2),
          isQueued
        });
        
        setSelectedService(''); setSelectedServiceId(''); setServiceDetails(null);
        setLink(''); setQuantity(''); setCustomComments(''); setUsernames('');
        setServiceSearch(''); setShowServiceDropdown(false);
        await loadUserOrders();
        setTimeout(() => { setActiveView('orders'); setOrderSuccess(null); }, 2000);
      } else if (data?.error) {
        // ✅ Check if it's a provider balance error
        if (data.error.includes('Not enough funds') || data.error.includes('insufficient')) {
          setOrderError('Provider balance is currently low. Your order has been queued and will be processed automatically when funds are available.');
        } else {
          setOrderError(data.error);
        }
      } else {
        setOrderError('Failed to place order. Unknown response.');
      }
    } catch (err: any) {
      setOrderError(err.message || 'Order placement failed. Please try again.');
    } finally {
      setOrderLoading(false);
    }
  };

  // ── Misc ──────────────────────────────────────────────────────────────────
  const handleLoadMore = () => setVisibleCount(prev => prev + PAGE_SIZE);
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
      setTimeout(() => setOrderError(''), 3000); return;
    }
    setLastRefresh(now);
    await refreshOrderStatuses(false, ordersRef.current);
    if (currentUser) await fetchUserBalance(currentUser.uid);
  };

  // ── Render ────────────────────────────────────────────────────────────────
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
                {activeView === 'orders' ? 'Orders Section' : 'New Order'}
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1.5 flex items-center gap-2">
                <Activity size={10} className="text-blue-500 animate-pulse" />
                {activeView === 'orders'
                  ? currentUser ? `${filteredOrders.length} Active Orders` : 'Sign in to view orders'
                  : `Deploy New Order · ${p.label} Provider`}
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {currentUser && (
                <div className="hidden md:flex items-center gap-2.5 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl shadow-lg shadow-blue-600/20">
                  <Wallet size={16} />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-80">Balance</span>
                    <span className="text-sm font-black">LKR {userBalance.total_balance}</span>
                  </div>
                </div>
              )}

              <button
                onClick={() => { setActiveView('orders'); setOrderSuccess(null); setOrderError(''); }}
                className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border ${
                  activeView === 'orders'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/30'
                    : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-blue-500'
                }`}>
                Orders
              </button>

              <button
                onClick={() => {
                  if (!currentUser) { setOrderError('Please sign in to place an order'); return; }
                  setActiveView('new'); setOrderSuccess(null); setOrderError('');
                }}
                className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border flex items-center gap-2 ${
                  activeView === 'new'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/30'
                    : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5 hover:border-blue-500'
                }`}>
                <PlusCircle size={15} />New Order
              </button>

              {currentUser && activeView === 'orders' && (
                <button
                  onClick={handleManualRefresh} disabled={loading || refreshing}
                  className="hidden md:flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95">
                  <RefreshCw size={14} className={(loading || refreshing) ? 'animate-spin' : ''} />
                  <span className="text-xs font-black uppercase tracking-widest">Refresh</span>
                </button>
              )}
            </div>
          </div>

          {/* Stats cards - ✅ Added Queued card */}
          {activeView === 'orders' && currentUser && (
            <div className="hidden md:grid grid-cols-5 gap-4 pt-2">
              {[
                { label: 'Total Orders', value: orderStats.total, cls: 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10', textCls: 'text-slate-900 dark:text-white' },
                { label: 'Completed',    value: orderStats.completed, cls: 'bg-emerald-500/5 border-emerald-500/20', textCls: 'text-emerald-600' },
                { label: 'In Progress',  value: orderStats.processing + orderStats.pending, cls: 'bg-amber-500/5 border-amber-500/20', textCls: 'text-amber-600' },
                { label: 'Queued',       value: orderStats.queued, cls: 'bg-purple-500/5 border-purple-500/20', textCls: 'text-purple-600' },
                { label: 'Total Spent',  value: `LKR ${orderStats.totalSpentLkr}`, sub: `≈ $${orderStats.totalSpentUsd}`, cls: 'bg-blue-500/5 border-blue-500/20', textCls: 'text-blue-600' },
              ].map(({ label, value, sub, cls, textCls }) => (
                <div key={label} className={`rounded-2xl border p-4 ${cls}`}>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">{label}</p>
                  <p className={`text-2xl font-black ${textCls}`}>{value}</p>
                  {sub && <p className="text-xs font-bold text-blue-400/70 mt-0.5">{sub}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Sticky Mini Header — orders ───────────────────────────────────── */}
      {!showHeader && activeView === 'orders' && currentUser && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-2 md:gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500" size={16} />
              <input type="text" placeholder="Search orders..." value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setVisibleCount(20); }}
                className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all" />
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {statusFilters.slice(0, 4).map(s => (
                <button key={s} onClick={() => { setActiveStatus(s); setVisibleCount(20); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest whitespace-nowrap border flex-shrink-0 transition-all ${
                    activeStatus === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/5'
                  }`}>{s}</button>
              ))}
              {currentUser && (
                <div className="flex items-center gap-1 bg-blue-600/10 px-3 py-1.5 rounded-lg md:hidden flex-shrink-0">
                  <Wallet size={11} className="text-blue-600" />
                  <span className="text-xs font-black text-blue-600">LKR {userBalance.total_balance}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Sticky Mini Header — new order ───────────────────────────────── */}
      {!showHeader && activeView === 'new' && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <ShoppingCart size={16} className={p.accentText} />
            <p className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
              New Order · {p.label} Provider
            </p>
            {currentUser && (
              <div className="ml-auto flex items-center gap-1.5 bg-blue-600/10 px-3 py-1.5 rounded-lg">
                <Wallet size={12} className="text-blue-600" />
                <span className="text-xs font-black text-blue-600">LKR {userBalance.total_balance}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div className="mt-3 pt-1">
        {!currentUser ? (
          <div className="max-w-3xl mx-auto py-20 text-center">
            <div className="bg-white dark:bg-white/5 rounded-[2.5rem] border border-slate-200 dark:border-white/10 p-12">
              <Activity size={48} className="mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Sign In Required</h3>
              <p className="text-sm text-slate-500 mb-6">Please sign in to view your orders and place new missions</p>
              <button className="px-8 py-4 bg-blue-600 text-white rounded-xl font-black text-sm uppercase tracking-widest">Sign In</button>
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
                      className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-black uppercase tracking-widest hover:border-blue-500 transition-all">
                      <Filter size={13} />{activeStatus}
                    </button>
                    {filterOpen && (
                      <div className="absolute z-50 mt-2 w-48 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                        {statusFilters.map(s => (
                          <button key={s} onClick={() => { setActiveStatus(s); setFilterOpen(false); setVisibleCount(20); }}
                            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeStatus === s ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={dateDropdownRef}>
                    <button onClick={() => setDateFilterOpen(!dateFilterOpen)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-black uppercase tracking-widest hover:border-blue-500 transition-all">
                      <Calendar size={13} />{dateRange}
                    </button>
                    {dateFilterOpen && (
                      <div className="absolute z-50 mt-2 w-48 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                        {dateFilters.map(d => (
                          <button key={d} onClick={() => { setDateRange(d); setDateFilterOpen(false); setVisibleCount(20); }}
                            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${dateRange === d ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {refreshing && (
                    <span className="text-xs font-bold text-blue-500 flex items-center gap-1.5">
                      <Loader2 size={12} className="animate-spin" />Updating...
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-400">Showing {visibleOrders.length} of {filteredOrders.length}</span>
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
                    {['Order ID', 'Service', 'Provider', 'Link', 'Quantity', 'Charge', 'Status', 'Date', 'Remains'].map(h => (
                      <th key={h} className="px-6 py-4 text-xs font-black uppercase tracking-widest text-slate-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {loading ? (
                    <tr><td colSpan={9} className="py-24 text-center">
                      <Loader2 className="mx-auto animate-spin text-blue-600 mb-4" size={32} />
                      <p className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">Loading Orders...</p>
                    </td></tr>
                  ) : visibleOrders.length > 0 ? visibleOrders.map((order: any) => {
                    const badge = getOrderStatusBadge(order.status || 'Pending');
                    const Icon  = badge.icon;
                    const isP   = order.provider === 'premium';
                    return (
                      <tr key={order.id} className="hover:bg-blue-600/5 transition-all group cursor-default">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-blue-600 text-sm">#{order.orderId}</span>
                            <button onClick={() => copyToClipboard(order.orderId)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <Copy size={13} className="text-slate-400 hover:text-blue-500" />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 max-w-[200px]">
                          <p className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">{order.serviceName}</p>
                          <p className="text-xs font-semibold text-slate-400 mt-0.5">ID: {order.serviceId}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs font-black px-2.5 py-1 rounded-lg border flex items-center gap-1.5 w-fit whitespace-nowrap ${
                            isP ? 'bg-violet-500/10 text-violet-600 border-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                          }`}>
                            {isP ? <Shield size={10}/> : <Globe size={10}/>}
                            {isP ? 'Premium' : 'Default'}
                          </span>
                        </td>
                        <td className="px-6 py-4 max-w-[130px]">
                          {order.link ? (
                            <a href={order.link} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline truncate">
                              <Link2 size={11} className="shrink-0" />
                              <span className="truncate">{order.link.replace(/^https?:\/\//,'').substring(0,20)}...</span>
                            </a>
                          ) : <span className="text-xs text-slate-400">—</span>}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{order.quantity?.toLocaleString()}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-black text-slate-900 dark:text-white text-sm whitespace-nowrap">LKR {parseFloat(order.charge||0).toFixed(2)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`${badge.color} border text-xs font-black px-2.5 py-1 rounded-lg flex items-center gap-1.5 w-fit whitespace-nowrap`}>
                            <Icon size={12} />{badge.text}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">{order.created_at ? formatDate(order.created_at) : '—'}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{order.remains?.toLocaleString() || '0'}</span>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={9} className="py-20 text-center">
                      <AlertCircle size={32} className="mx-auto text-slate-400 mb-3" />
                      <p className="text-sm font-black uppercase text-slate-400 tracking-widest">No orders found</p>
                      <button onClick={() => setActiveView('new')} className="mt-4 px-5 py-3 bg-blue-600 text-white rounded-xl text-sm font-black uppercase tracking-widest inline-flex items-center gap-2">
                        <PlusCircle size={14} />Place First Order
                      </button>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile order cards */}
            <div className="md:hidden space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <div className="relative" ref={dropdownRef}>
                  <button onClick={() => setFilterOpen(!filterOpen)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-black uppercase whitespace-nowrap">
                    <Filter size={13}/>{activeStatus}
                  </button>
                  {filterOpen && (
                    <div className="absolute z-50 mt-2 w-44 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                      {statusFilters.map(s => (
                        <button key={s} onClick={() => { setActiveStatus(s); setFilterOpen(false); }}
                          className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold uppercase ${activeStatus === s ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{s}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative" ref={dateDropdownRef}>
                  <button onClick={() => setDateFilterOpen(!dateFilterOpen)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-black uppercase whitespace-nowrap">
                    <Calendar size={13}/>{dateRange === 'All time' ? 'All' : dateRange}
                  </button>
                  {dateFilterOpen && (
                    <div className="absolute z-50 mt-2 w-44 bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-2">
                      {dateFilters.map(d => (
                        <button key={d} onClick={() => { setDateRange(d); setDateFilterOpen(false); }}
                          className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold uppercase ${dateRange === d ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{d}</button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={handleManualRefresh} disabled={loading || refreshing}
                  className="p-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl shrink-0">
                  <RefreshCw size={15} className={(loading || refreshing) ? 'animate-spin' : ''} />
                </button>
              </div>

              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500" size={16} />
                <input type="text" placeholder="Search orders..." value={searchTerm}
                  onChange={e => { setSearchTerm(e.target.value); setVisibleCount(20); }}
                  className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-3 pl-10 pr-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all" />
              </div>

              {loading ? (
                <div className="py-16 text-center"><Loader2 className="mx-auto animate-spin text-blue-600" size={32} /></div>
              ) : visibleOrders.length > 0 ? visibleOrders.map((order: any) => {
                const badge = getOrderStatusBadge(order.status || 'Pending');
                const Icon  = badge.icon;
                const isP   = order.provider === 'premium';
                // ✅ Check if order is queued
                const isQueued = order.status?.toLowerCase().includes('queued');
                return (
                  <div key={order.id} className="bg-white dark:bg-white/5 p-5 rounded-[1.8rem] border border-slate-200 dark:border-white/10 shadow-sm">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-blue-600 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20">#{order.orderId}</span>
                        <span className={`text-xs font-black px-2.5 py-1 rounded-lg border flex items-center gap-1 ${isP ? 'bg-violet-500/10 text-violet-600 border-violet-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>
                          {isP ? <Shield size={10}/> : <Globe size={10}/>}{isP ? 'Premium' : 'Default'}
                        </span>
                        <span className={`${badge.color} border text-xs font-black px-2.5 py-1 rounded-lg flex items-center gap-1`}>
                          <Icon size={11}/>{badge.text}
                        </span>
                      </div>
                      <button onClick={() => copyToClipboard(order.orderId)} className="p-2 text-slate-400 hover:text-blue-600 shrink-0">
                        <Copy size={15} />
                      </button>
                    </div>
                    {/* ✅ Queue indicator for queued orders */}
                    {isQueued && (
                      <div className="mb-3 p-2 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                        <p className="text-xs font-bold text-purple-600 flex items-center gap-1.5">
                          <Clock size={12} /> Queued - Processing automatically
                        </p>
                      </div>
                    )}
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-2 leading-snug">{order.serviceName}</h4>
                    {order.link && (
                      <a href={order.link} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-3 truncate">
                        <Link2 size={11}/>{order.link.substring(0, 40)}...
                      </a>
                    )}
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-white/5">
                      <div><p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">Quantity</p><p className="text-base font-black text-slate-900 dark:text-white">{order.quantity?.toLocaleString()}</p></div>
                      <div><p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">Charge</p><p className="text-base font-black text-blue-600">LKR {parseFloat(order.charge||0).toFixed(2)}</p></div>
                      <div><p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">Date</p><p className="text-xs font-semibold text-slate-500">{order.created_at ? formatDate(order.created_at) : '—'}</p></div>
                      <div><p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">Remains</p><p className="text-sm font-bold text-slate-700 dark:text-slate-200">{order.remains?.toLocaleString()||'0'}</p></div>
                    </div>
                  </div>
                );
              }) : (
                <div className="py-16 text-center bg-white dark:bg-white/5 rounded-[2rem] border border-slate-200 dark:border-white/10">
                  <AlertCircle size={32} className="mx-auto text-slate-400 mb-3" />
                  <p className="text-sm font-black uppercase text-slate-400">No orders found</p>
                  <button onClick={() => setActiveView('new')} className="mt-4 px-5 py-3 bg-blue-600 text-white rounded-xl text-sm font-black uppercase inline-flex items-center gap-2">
                    <PlusCircle size={14}/>Place Order
                  </button>
                </div>
              )}
              {!loading && filteredOrders.length > visibleCount && (
                <button onClick={handleLoadMore} className="w-full py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl font-black text-sm text-slate-900 dark:text-white flex items-center justify-center gap-2">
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
                <p className="text-xs text-slate-400 font-medium">Showing {Math.min(visibleCount, filteredOrders.length)} of {filteredOrders.length}</p>
                <button onClick={handleLoadMore}
                  className="group flex items-center gap-3 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-8 py-4 rounded-2xl font-black text-sm text-slate-900 dark:text-white hover:border-blue-500 hover:text-blue-500 transition-all shadow-xl active:scale-95">
                  Load More Orders <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform"/>
                </button>
              </div>
            )}
          </>

        ) : (
          /* ──────────────── NEW ORDER FORM ──────────────── */
          <div className="max-w-3xl mx-auto">

            {/* ✅ Updated Success banner with queue support */}
            {orderSuccess && (
              <div className={`mb-6 p-5 border rounded-2xl flex items-center justify-between gap-4 ${
                orderSuccess.isQueued 
                  ? 'bg-purple-500/10 border-purple-500/20' 
                  : 'bg-emerald-500/10 border-emerald-500/20'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    orderSuccess.isQueued 
                      ? 'bg-purple-500/20 text-purple-500' 
                      : 'bg-emerald-500/20 text-emerald-500'
                  }`}>
                    {orderSuccess.isQueued ? <Clock size={20} /> : <CheckCircle size={20} />}
                  </div>
                  <div>
                    <p className={`text-sm font-black ${orderSuccess.isQueued ? 'text-purple-600' : 'text-emerald-600'}`}>
                      {orderSuccess.message}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      Order ID: #{orderSuccess.order} · Charged: LKR {orderSuccess.price}
                      {orderSuccess.isQueued && (
                        <span className="ml-2 text-purple-500">⏳ Will process automatically</span>
                      )}
                    </p>
                  </div>
                </div>
                <button onClick={() => { setActiveView('orders'); setOrderSuccess(null); }}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase whitespace-nowrap ${
                    orderSuccess.isQueued 
                      ? 'bg-purple-500/20 text-purple-600' 
                      : 'bg-emerald-500/20 text-emerald-600'
                  }`}>
                  View Orders
                </button>
              </div>
            )}

            {/* Error banner */}
            {orderError && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3">
                <XCircle size={18} className="text-red-500 shrink-0" />
                <p className="text-sm font-semibold text-red-500">{orderError}</p>
              </div>
            )}

            {/* Insufficient balance warning */}
            {insufficientBalance && serviceDetails && !orderError && (
              <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-3">
                <AlertCircle size={18} className="text-amber-500 shrink-0" />
                <p className="text-sm font-semibold text-amber-600">
                  Insufficient funds — you need LKR {getPriceLkr(
                    isCustomCommentsService() 
                      ? customComments.split('\n').filter(c => c.trim() !== '').length 
                      : parseInt(quantity) || 0, 
                    serviceDetails?.rate || 0
                  ).toFixed(2)} but have LKR {userBalance.total_balance}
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
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">
                  Fill the form below to start your mission
                </p>

                {/* Provider toggle */}
                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400 mr-1">Service Type:</span>
                  {(Object.keys(PROVIDERS) as ProviderKey[]).map(key => {
                    const Icon = PROVIDERS[key].icon;
                    return (
                      <button key={key} type="button" onClick={() => handleProviderSwitch(key)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-black uppercase tracking-widest transition-all active:scale-95 ${
                          activeProvider === key ? PROVIDERS[key].activeClass : PROVIDERS[key].inactiveClass
                        }`}>
                        <Icon size={14}/>{PROVIDERS[key].label}
                        {activeProvider === key && <span className="w-1.5 h-1.5 rounded-full bg-white/70 ml-0.5"/>}
                      </button>
                    );
                  })}
                  {activeProvider === 'premium' && (
                    <span className="text-xs font-black text-violet-600 bg-violet-500/10 border border-violet-500/20 px-2.5 py-1 rounded-lg">
                      Non-drop · Guaranteed
                    </span>
                  )}
                </div>
              </div>

              <form onSubmit={placeOrder} className="p-6 md:p-8 space-y-6">

                {/* ── Service selection ── */}
                <div>
                  <FieldLabel icon={Hash} required badge={p.label}>Select Service</FieldLabel>
                  <div className="relative">
                    <button type="button" onClick={() => setShowServiceDropdown(!showServiceDropdown)} disabled={navigationLoading}
                      className={`w-full bg-white dark:bg-white/5 border rounded-2xl p-4 text-left flex justify-between items-center transition-all disabled:opacity-70 hover:shadow-md ${
                        activeProvider === 'premium' ? 'border-slate-200 dark:border-white/10 hover:border-violet-400' : 'border-slate-200 dark:border-white/10 hover:border-blue-500'
                      }`}>
                      <div className="flex-1 min-w-0">
                        {navigationLoading ? (
                          <div className="flex items-center gap-3">
                            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0"/>
                            <p className="text-sm font-semibold text-slate-400">Loading service details...</p>
                          </div>
                        ) : serviceDetails ? (
                          <div>
                            <p className="font-black text-slate-900 dark:text-white text-sm leading-snug">{serviceDetails.name}</p>
                            <p className="text-xs font-semibold text-slate-400 mt-1">
                              ID: {serviceDetails.service} &nbsp;·&nbsp; Min: {Number(serviceDetails.min).toLocaleString()} &nbsp;·&nbsp; Max: {Number(serviceDetails.max).toLocaleString()}
                            </p>
                            <span className={`text-sm font-black mt-1 inline-block ${p.accentText}`}>
                              LKR {getRateLkr(serviceDetails.rate).toFixed(2)} / 1,000
                            </span>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400 font-medium">Choose a service to deploy</p>
                        )}
                      </div>
                      {!navigationLoading && (
                        <ChevronUp size={18} className={`shrink-0 ml-3 transition-transform ${showServiceDropdown ? '' : 'rotate-180'} text-slate-400`}/>
                      )}
                    </button>

                    {showServiceDropdown && !navigationLoading && (
                      <div className="absolute z-50 mt-2 w-full bg-white dark:bg-[#020617] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl p-3 max-h-96 overflow-y-auto">
                        <div className="mb-3 relative">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                          <input type="text" placeholder={`Search ${p.label} services...`} value={serviceSearch}
                            onChange={e => setServiceSearch(e.target.value)}
                            className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-sm font-medium focus:border-blue-600 outline-none"
                            autoFocus/>
                        </div>
                        <div className="space-y-0.5 max-h-72 overflow-y-auto">
                          {loadingServices ? (
                            <div className="py-8 text-center"><Loader2 size={24} className="mx-auto animate-spin text-blue-600"/></div>
                          ) : filteredServices.length > 0 ? (
                            <>
                              {filteredServices.slice(0, visibleCount).map(svc => (
                                <button key={svc.service} type="button"
                                  onClick={() => { setSelectedService(svc.name); setSelectedServiceId(svc.service.toString()); setServiceSearch(''); setShowServiceDropdown(false); setVisibleCount(20); }}
                                  className="w-full text-left px-3 py-3 rounded-xl hover:bg-blue-600/10 transition-all">
                                  <p className="font-bold text-slate-900 dark:text-white text-sm leading-snug">{svc.name}</p>
                                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                                    <span className={`text-xs font-black px-1.5 py-0.5 rounded ${activeProvider === 'premium' ? 'bg-violet-500/10 text-violet-600' : 'bg-blue-500/10 text-blue-600'}`}>
                                      ID: {svc.service}
                                    </span>
                                    <span className={`text-xs font-black ${p.accentText}`}>
                                      LKR {getRateLkr(svc.rate).toFixed(2)}/1k
                                    </span>
                                    <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                                      {Number(svc.min).toLocaleString()} – {Number(svc.max).toLocaleString()}
                                    </span>
                                  </div>
                                </button>
                              ))}
                              {filteredServices.length > visibleCount && (
                                <button onClick={() => setVisibleCount(v => v + 20)}
                                  className="w-full mt-2 py-2.5 bg-slate-100 dark:bg-white/5 rounded-xl text-xs font-black uppercase text-blue-600 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center gap-2 border border-slate-200 dark:border-white/10">
                                  Load More <ArrowRight size={12}/>
                                </button>
                              )}
                              <div className="text-xs font-semibold text-slate-400 text-center pt-2">
                                Showing {Math.min(visibleCount, filteredServices.length)} of {filteredServices.length}
                              </div>
                            </>
                          ) : (
                            <p className="py-6 text-center text-sm font-semibold text-slate-500">No services found</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Link ── */}
                <div>
                  <FieldLabel icon={Link2} required>Link / Username</FieldLabel>
                  <input type="text" value={link} onChange={e => setLink(e.target.value)}
                    placeholder="Enter profile URL or username"
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl p-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all placeholder:text-slate-400" required/>
                </div>

                {/* ── Quantity / Custom Comments ── */}
                {serviceDetails && (
                  <div>
                    {isCustomCommentsService() ? (
                      <>
                        <FieldLabel icon={MessageCircle} required>Custom Comments</FieldLabel>
                        <textarea
                          value={customComments}
                          onChange={e => setCustomComments(e.target.value)}
                          placeholder="Enter one comment per line (e.g.&#10;Great service&#10;Love it&#10;Excellent)"
                          rows={5}
                          className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl p-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all resize-none placeholder:text-slate-400"
                        />
                        <p className="text-xs text-slate-400 mt-1">
                          Each line = 1 comment. Total: <span className="font-bold text-blue-600">
                            {customComments.split('\n').filter(c => c.trim() !== '').length}
                          </span> comments
                        </p>
                        {customComments && customComments.split('\n').filter(c => c.trim() !== '').length > 0 && (
                          <div className={`mt-3 p-4 rounded-2xl border ${p.accentBg} ${p.accentBorder}`}>
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Total Price</span>
                              <span className={`text-2xl font-black ${p.accentText}`}>
                                LKR {getPriceLkr(
                                  customComments.split('\n').filter(c => c.trim() !== '').length,
                                  serviceDetails.rate
                                ).toFixed(2)}
                              </span>
                            </div>
                            <p className="text-xs text-violet-400/70 mt-1 text-right font-medium">Rate includes quality premium</p>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <FieldLabel icon={DollarSign} required>Quantity</FieldLabel>
                        <input
                          type="number"
                          value={quantity}
                          onChange={e => setQuantity(e.target.value)}
                          placeholder={serviceDetails ? `Min: ${Number(serviceDetails.min).toLocaleString()} — Max: ${Number(serviceDetails.max).toLocaleString()}` : 'Enter quantity'}
                          min={serviceDetails?.min || 10}
                          max={serviceDetails?.max || 1000000}
                          className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl p-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all placeholder:text-slate-400"
                          required
                        />
                        {serviceDetails && quantity && (
                          <div className={`mt-3 p-4 rounded-2xl border ${p.accentBg} ${p.accentBorder}`}>
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Total Price</span>
                              <span className={`text-2xl font-black ${p.accentText}`}>
                                LKR {getPriceLkr(parseInt(quantity)||0, serviceDetails.rate).toFixed(2)}
                              </span>
                            </div>
                            <p className="text-xs text-violet-400/70 mt-1 text-right font-medium">Rate includes quality premium</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* ── Usernames ── */}
                <div>
                  <FieldLabel>Usernames (Optional)</FieldLabel>
                  <textarea value={usernames} onChange={e => setUsernames(e.target.value)}
                    placeholder="Enter usernames (one per line)" rows={3}
                    className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl p-4 font-semibold text-sm focus:border-blue-600 outline-none transition-all resize-none placeholder:text-slate-400"/>
                </div>

                {/* ── Balance ── */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                  <span className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                    <Wallet size={15}/>Your Balance
                  </span>
                  <div className="text-right">
                    <p className="text-lg font-black text-slate-900 dark:text-white">LKR {userBalance.total_balance}</p>
                    <p className="text-xs font-semibold text-slate-400">≈ ${convertLkrToUsd(parseFloat(userBalance.total_balance), usdRate).toFixed(2)} USD</p>
                  </div>
                </div>

                {/* ── Submit ── */}
                <div className="flex flex-col md:flex-row gap-3 pt-2">
                  <button type="submit"
                    disabled={orderLoading || !selectedServiceId || !link || !currentUser || insufficientBalance}
                    className={`flex-1 text-white p-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${p.accentButton}`}>
                    {orderLoading
                      ? <><Loader2 size={17} className="animate-spin"/>Processing...</>
                      : insufficientBalance
                      ? <><AlertCircle size={17}/>Insufficient Funds</>
                      : <><Send size={17}/>Place Order</>}
                  </button>
                  <button type="button" onClick={() => setActiveView('orders')}
                    className="px-6 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl font-black text-sm uppercase tracking-widest text-slate-700 dark:text-slate-300 hover:border-slate-400 transition-all">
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
        className="fixed bottom-24 right-6 w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-blue-600 shadow-2xl border border-slate-200 dark:border-white/10 z-50 md:hidden active:scale-90 transition-transform hover:bg-blue-600 hover:text-white">
        <ChevronUp size={24}/>
      </button>

      {/* Error state */}
      {error && !loading && activeView === 'orders' && currentUser && (
        <div className="py-20 text-center">
          <div className="bg-red-500/10 text-red-500 p-8 rounded-[2rem] border border-red-500/20 max-w-sm mx-auto inline-block">
            <Zap size={24} className="mx-auto mb-3"/>
            <p className="text-sm font-black uppercase tracking-widest">{error}</p>
            <button onClick={handleManualRefresh} className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-black uppercase">Retry</button>
          </div>
        </div>
      )}
    </div>
  );
}
