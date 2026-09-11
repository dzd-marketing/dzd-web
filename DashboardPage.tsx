import React, { useState, useEffect, useRef } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { 
  ChevronLeft, ChevronRight, LayoutGrid, List, PlusCircle,
  History, CreditCard, Settings, Zap, Wallet, Menu, Activity, Ticket, Heart, User, HandCoins
} from 'lucide-react';
import DashboardHomeView from './DashboardHomeView';
import ServicesPageView from './ServicesPageView';
import SriLankaServicesView from './sl/SriLankaServicesView';
import OrdersPageView from './OrdersPageView';
import FavouritesPageView from './Favouritespageview';
import Tickets from './Tickets';
import WalletPage from './wallet/BillingPageView';
import AccountPageView from './AccountPage';
import RefundPageView from './RefundHistoryPage';
import { SriLankaFlagIcon } from './components/SriLankaFlag';

const API_KEY = import.meta.env.VITE_SMM_API_KEY;
const BASE_URL = import.meta.env.VITE_SMM_API_URL;

export const fetchSmmApi = async (params: Record<string, string>) => {
  try {
    if (params.action === 'services') {
      console.log('📦 Loading services from worker cache...');
      const response = await fetch('https://smm-services-cache.sitewasd2026.workers.dev/api/services');
      if (!response.ok) throw new Error(`Worker returned ${response.status}`);
      const data = await response.json();
      if (Array.isArray(data)) return data;
      if (data?.services && Array.isArray(data.services)) return data.services;
      console.error('Unexpected worker response:', data);
      return [];
    }
    console.log(`🔄 Proxying ${params.action} to SMM API...`);
    const response = await fetch('https://api.dzd-marketing.site/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

export default function DashboardPage({ user }: any) {
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLDivElement>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const getCurrentTabFromPath = () => {
    const path = location.pathname.split('/').pop() || 'home';
    const validTabs = ['home', 'sl-services', 'services', 'orders', 'wallet', 'tickets', 'favourites', 'account', 'refunds'];
    return validTabs.includes(path) ? path : 'home';
  };

  const [activeTab, setActiveTab] = useState(getCurrentTabFromPath());

  useEffect(() => {
    setActiveTab(getCurrentTabFromPath());
  }, [location.pathname]);

  useEffect(() => {
    const updateBalance = async () => {
      setLoadingBalance(true);
      try {
        const data = await fetchSmmApi({ action: 'balance' });
        if (data?.balance) setBalance(data.balance);
      } catch (err) {
        console.error('Balance Protocol Sync Failed. Proxy might be offline.');
      } finally {
        setLoadingBalance(false);
      }
    };
    updateBalance();
  }, []);

  if (!user) return <Navigate to="/" />;

 const menuItems = [
  { id: 'sl-services', label: 'SL Audience', icon: <SriLankaFlagIcon />, color: 'text-orange-500', path: '/dashboard/sl-services', badge: 'NEW' },
  { id: 'home',        label: 'Dashboard',  icon: <LayoutGrid />, color: 'text-blue-500',   path: '/dashboard/home' },
  { id: 'services',    label: 'Services',    icon: <List />,       color: 'text-indigo-500', path: '/dashboard/services' },
  { id: 'orders',      label: 'Orders',      icon: <History />,    color: 'text-pink-500',   path: '/dashboard/orders' },
  { id: 'favourites',  label: 'Favourites',  icon: <Heart />,      color: 'text-rose-500',   path: '/dashboard/favourites' },
  { id: 'wallet',      label: 'Wallet',      icon: <Wallet />,     color: 'text-amber-500',  path: '/dashboard/wallet' },
  { id: 'tickets',     label: 'Tickets',     icon: <Ticket />,     color: 'text-slate-500',  path: '/dashboard/tickets' },
  { id: 'account',     label: 'Account',     icon: <User />,       color: 'text-green-500',  path: '/dashboard/account' },
  { id: 'refunds',     label: 'Refunds',     icon: <HandCoins/>,    color: 'text-emerald-500', path: '/dashboard/refunds' },  // ✅ Add this
];

  const handleTabChange = (tabId: string, path: string) => {
    setActiveTab(tabId);
    navigate(path);
  };

 const renderContent = () => {
  switch (activeTab) {
    case 'home':
      return <DashboardHomeView user={user} balance={balance} />;
    case 'sl-services':
      return <SriLankaServicesView user={user} scrollContainerRef={mainRef} />;
    case 'services':
      return <ServicesPageView scrollContainerRef={mainRef} />;
    case 'orders':
      return <OrdersPageView scrollContainerRef={mainRef} />;
    case 'favourites':
      return <FavouritesPageView scrollContainerRef={mainRef} />;
    case 'tickets':
      return <Tickets scrollContainerRef={mainRef} />;
    case 'wallet':
      return <WalletPage user={user} scrollContainerRef={mainRef} />;
    case 'account':
      return <AccountPageView user={user} scrollContainerRef={mainRef} />;
    case 'refunds':  // ✅ Add this case
      return <RefundPageView user={user} scrollContainerRef={mainRef} />;
    default:
      return (
        <div className="h-[60vh] flex flex-col items-center justify-center text-center animate-fade-in bg-white dark:bg-white/5 rounded-[3.5rem] border border-slate-200 dark:border-white/5 p-12">
          <div className="w-24 h-24 bg-blue-600/10 rounded-[2.5rem] flex items-center justify-center text-blue-600 mb-8 border border-blue-500/20">
            <Activity size={40} className="animate-pulse" />
          </div>
          <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-3">
            Node: {activeTab}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px] max-w-sm leading-relaxed">
            Establishing encrypted link to the {activeTab} protocol hub.
          </p>
        </div>
      );
  }
};

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-dark pt-20 overflow-hidden font-sans">

      {/* DESKTOP SIDEBAR */}
      <aside className={`hidden md:flex relative z-40 bg-white dark:bg-[#050b1a] border-r border-slate-200 dark:border-white/5 transition-all duration-500 ease-in-out flex-col ${sidebarOpen ? 'w-80' : 'w-24'}`}>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-4 top-10 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 active:scale-90 transition-all z-50 border-4 border-slate-50 dark:border-dark"
        >
          {sidebarOpen ? <ChevronLeft size={14} strokeWidth={3} /> : <ChevronRight size={14} strokeWidth={3} />}
        </button>

        <div className="flex-1 py-10 px-4 space-y-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id, item.path)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all group relative ${
                activeTab === item.id
                  ? 'bg-blue-600 text-white shadow-2xl shadow-blue-600/30'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <div className={`shrink-0 transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-white' : item.color}`}>
                {React.cloneElement(item.icon as any, {
                  size: 24,
                  strokeWidth: activeTab === item.id ? 2.5 : 2,
                  ...(item.id === 'favourites' && activeTab === item.id ? { fill: 'currentColor' } : {})
                })}
              </div>
              {sidebarOpen && (
                <span className="font-black uppercase tracking-[0.15em] text-[10px] whitespace-nowrap">
                  {item.label}
                </span>
              )}
              {sidebarOpen && (item as any).badge && (
                <span className={`ml-auto px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider ${
                  activeTab === item.id
                    ? 'bg-white/25 text-white'
                    : 'bg-amber-400/15 text-amber-600 dark:text-amber-400 border border-amber-400/30'
                }`}>
                  {(item as any).badge}
                </span>
              )}
              {!sidebarOpen && (item as any).badge && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#050b1a]" />
              )}
              {!sidebarOpen && (
                <div className="absolute left-full ml-4 px-3 py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all whitespace-nowrap z-50 shadow-2xl">
                  {item.label}
                </div>
              )}
            </button>
          ))}

          {!sidebarOpen && (
            <div className="flex justify-center py-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                <Zap size={18} fill="currentColor" />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main
        ref={mainRef}
        className="flex-1 overflow-y-auto no-scrollbar p-4 md:p-8 lg:p-12 relative pb-32 md:pb-12 bg-[#fcfdfe] dark:bg-[#020617]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10">
          {renderContent()}
        </div>
      </main>

      {/* MOBILE BOTTOM NAV — shows all 6 most important tabs */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-16 bg-white dark:bg-[#050b1a] border-t border-slate-200 dark:border-white/10 flex items-center justify-between px-2 z-50">
        {menuItems.slice(0, 6).map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id, item.path)}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-200 ${
                isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500'
              }`}
            >
              {React.cloneElement(item.icon as any, {
                size: 20,
                strokeWidth: isActive ? 2.5 : 2,
                ...(item.id === 'favourites' && isActive ? { fill: 'currentColor' } : {})
              })}
              <span className={`text-[10px] mt-1 font-semibold tracking-wide ${isActive ? 'opacity-100' : 'opacity-80'}`}>
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
