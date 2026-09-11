/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  DEV PREVIEW HARNESS — not part of the production build.
 *
 *  `vite build` only bundles index.html, so these two files
 *  (sl-preview.html + sl-preview.tsx) never ship. They exist so the
 *  Sri Lankan Audience page can be previewed without a logged-in account:
 *
 *      npm run dev  →  http://localhost:3000/sl-preview.html
 *
 *  It renders the real dashboard shell (sidebar + scroll container) with the
 *  SL Audience tab active, plus a light/dark toggle.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import React, { useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  LayoutGrid, List, History, Heart, Wallet, Ticket, User, HandCoins, Moon, Sun,
} from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import SriLankaServicesView from './sl/SriLankaServicesView';
import { SriLankaFlagIcon } from './components/SriLankaFlag';
import AIChatWidget from './AiChatWidget';

const mockUser = { uid: 'preview-user', username: 'Preview Customer', email: 'preview@dzd-marketing.site' };

const menuItems = [
  { id: 'sl-services', label: 'SL Audience', icon: <SriLankaFlagIcon />, color: 'text-orange-500', badge: 'NEW' },
  { id: 'home', label: 'Dashboard', icon: <LayoutGrid />, color: 'text-blue-500' },
  { id: 'services', label: 'Services', icon: <List />, color: 'text-indigo-500' },
  { id: 'orders', label: 'Orders', icon: <History />, color: 'text-pink-500' },
  { id: 'favourites', label: 'Favourites', icon: <Heart />, color: 'text-rose-500' },
  { id: 'wallet', label: 'Wallet', icon: <Wallet />, color: 'text-amber-500' },
  { id: 'tickets', label: 'Tickets', icon: <Ticket />, color: 'text-slate-500' },
  { id: 'account', label: 'Account', icon: <User />, color: 'text-green-500' },
  { id: 'refunds', label: 'Refunds', icon: <HandCoins />, color: 'text-emerald-500' },
];

function PreviewApp() {
  const mainRef = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(true);

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  return (
    <div className={`flex h-screen ${dark ? 'dark bg-dark' : 'bg-slate-50'} pt-0 overflow-hidden font-sans`}>
      {/* fake navbar strip */}
      <div className="fixed top-0 left-0 right-0 h-16 z-50 bg-white/90 dark:bg-[#050b1a]/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/5 flex items-center px-6 gap-3">
        <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm">D</div>
        <span className="font-black tracking-tight text-slate-900 dark:text-white">DzD Marketing</span>
        <span className="text-[9px] font-black uppercase tracking-[0.2em] px-2 py-1 rounded-lg bg-amber-400/15 text-amber-600 dark:text-amber-400 border border-amber-400/30">
          Dev preview
        </span>
        <button
          onClick={() => setDark(d => !d)}
          className="ml-auto w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <div className="flex w-full h-full pt-16">
        {/* sidebar (mirrors DashboardPage.tsx) */}
        <aside className="hidden md:flex relative z-40 bg-white dark:bg-[#050b1a] border-r border-slate-200 dark:border-white/5 w-80 flex-col">
          <div className="flex-1 py-10 px-4 space-y-2">
            {menuItems.map(item => {
              const active = item.id === 'sl-services';
              return (
                <button
                  key={item.id}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all group relative ${
                    active
                      ? 'bg-blue-600 text-white shadow-2xl shadow-blue-600/30'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <div className={`shrink-0 transition-transform group-hover:scale-110 ${active ? 'text-white' : item.color}`}>
                    {React.cloneElement(item.icon as any, { size: 24, strokeWidth: active ? 2.5 : 2 })}
                  </div>
                  <span className="font-black uppercase tracking-[0.15em] text-[10px] whitespace-nowrap">{item.label}</span>
                  {item.badge && (
                    <span className={`ml-auto px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider ${
                      active ? 'bg-white/25 text-white' : 'bg-amber-400/15 text-amber-600 dark:text-amber-400 border border-amber-400/30'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* main */}
        <main
          ref={mainRef}
          className="flex-1 overflow-y-auto no-scrollbar p-4 md:p-8 lg:p-12 relative pb-32 md:pb-12 bg-[#fcfdfe] dark:bg-[#020617]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />
          <div className="max-w-6xl mx-auto relative z-10">
            <SriLankaServicesView user={mockUser} scrollContainerRef={mainRef} />
          </div>
        </main>
      </div>

      {/* mobile bottom nav (mirrors DashboardPage.tsx) */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-16 bg-white dark:bg-[#050b1a] border-t border-slate-200 dark:border-white/10 flex items-center justify-between px-2 z-50">
        {menuItems.slice(0, 6).map(item => {
          const active = item.id === 'sl-services';
          return (
            <button
              key={item.id}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-200 ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500'
              }`}
            >
              {React.cloneElement(item.icon as any, { size: 20, strokeWidth: active ? 2.5 : 2 })}
              <span className={`text-[10px] mt-1 font-semibold tracking-wide ${active ? 'opacity-100' : 'opacity-80'}`}>
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Real Tawk.to bubble. Mounted under a /dashboard path so you can check
          the mobile offset: on phones it must float ABOVE the fake bottom nav
          instead of covering its last buttons. (AiChatWidget.tsx does this.) */}
      <MemoryRouter initialEntries={['/dashboard/sl-services']}>
        <AIChatWidget />
      </MemoryRouter>
    </div>
  );
}

const el = document.getElementById('root');
if (el) ReactDOM.createRoot(el).render(<PreviewApp />);
