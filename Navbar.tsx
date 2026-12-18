import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Zap, ChevronDown, LayoutGrid, User, Settings, LogOut, Menu, X,
  Moon, Sun, CreditCard, Home, ShoppingCart, History, HelpCircle,
  BarChart3, Wallet, Activity, Ticket, Info, Book, FileText, Mail, List,
  ExternalLink, ArrowRight, Shield, Code, BookOpen
} from 'lucide-react';

import { getWalletBalance } from './src/services/walletClient';
import { orderService } from './src/services/orderService';

// Swap for your real hosted logo path, e.g. '/assets/logo.png'
const LOGO_URL = '/dzd-logo.png';

export const ThemeToggle = ({ theme, toggleTheme }: { theme: string, toggleTheme: () => void }) => {
  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E5E5E5] dark:border-white/10 bg-[#F0F0F0] dark:bg-white/5 text-[#666666] dark:text-slate-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
};

export default function Navbar({ theme, toggleTheme, user, onLogout, onLoginClick, onSignupClick }: any) {
  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  // Live Data States
  const [navBalance, setNavBalance] = useState("0.00");
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  // --- API Data Fetching ---
  const fetchLiveStats = async (uid: string) => {
    try {
      const [data, orders] = await Promise.all([getWalletBalance(), orderService.getUserOrders(uid)]);
      setNavBalance(data.total_balance);
      setActiveOrdersCount(orders.filter((order: any) =>
        ['pending', 'processing', 'in progress', 'queue'].includes(String(order.status).toLowerCase())
      ).length);
    } catch (error) {
      setNavBalance("—");
      console.error("Navbar sync error:", error);
    }
  };
  useEffect(() => {
    if (user?.uid) {
      fetchLiveStats(user.uid);
      const interval = setInterval(() => fetchLiveStats(user.uid), 30000);
      return () => clearInterval(interval);
    }
  }, [user]);
  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    setProfileOpen(false);
  }, [user]);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);
  const closeMobileMenu = () => setIsOpen(false);
  const handleSignOut = () => {
    setProfileOpen(false);
    setIsOpen(false);
    onLogout();
  };
  const handleNavigation = (path: string) => {
    navigate(path);
    closeMobileMenu();
    setProfileOpen(false);
  };
  return (
    <nav className="fixed top-0 left-0 w-full z-[100]">
      {/* Header Bar - Catalyst Template Style */}
      <div className="relative z-[110] bg-[rgba(250,250,250,0.8)] dark:bg-[rgba(2,6,23,0.8)] backdrop-blur-xl border-b border-[#E5E5E5] dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo - Catalyst Style */}
            <Link to="/" className="flex items-center gap-2" onClick={closeMobileMenu}>
              {!logoFailed ? (
                <img
                  src={LOGO_URL}
                  alt="DzD Marketing"
                  className="h-8 lg:h-9 w-auto"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <>
                  <div className="w-8 h-8 lg:w-9 lg:h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                    <Zap size={18} className="lg:w-5 lg:h-5" fill="white" />
                  </div>
                  <span className="text-lg lg:text-xl font-extrabold text-[#111111] dark:text-white uppercase tracking-tighter">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                </>
              )}
            </Link>
            {/* Desktop Navigation - Catalyst Style with Blue Hover + Underline */}
            <div className="hidden md:flex items-center space-x-8 font-medium text-[14px]">
              <NavLink href="/" label="Home" />
              <NavLink href="/api" label="API" />
              <NavLink href="/about-us" label="About Us" />
              <NavLink href="/guaid" label="How To Use" />
              <NavLink href="/privacy-policy" label="Privacy Policy" />
              <NavLink href="/contact" label="Contact" />
              <NavLink href="/blogs" label="Blogs" />
            </div>
            {/* Desktop Right Section - Catalyst Style */}
            <div className="hidden md:flex items-center gap-4">
              <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
              {user ? (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-3 bg-[#F0F0F0] dark:bg-white/5 p-1.5 pr-4 rounded-[10px] border border-[#E5E5E5] dark:border-white/10 hover:border-blue-500 transition-all hover:shadow-[inset_0_1px_0_#FFFFFF]"
                  >
                    <div className="w-8 h-8 rounded-[8px] bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
                      {(user.fullName?.[0] || user.name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                    </div>
                    <div className="flex flex-col items-start hidden lg:flex">
                      <span className="text-[11px] font-semibold text-[#111111] dark:text-white leading-none mb-1">
                        {user.fullName || user.name || 'Account'}
                      </span>
                      <span className="text-[10px] font-medium text-blue-600 leading-none">
                        LKR {navBalance}
                      </span>
                    </div>
                    <ChevronDown size={14} className={`text-[#999999] transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-[#FFFFFF] dark:bg-[#0a0f1c] rounded-[16px] shadow-[0_2px_12px_rgba(0,0,0,0.06)] border border-[#E5E5E5] dark:border-white/10 py-2">
                      <div className="px-4 py-3 border-b border-[#E5E5E5] dark:border-white/5">
                        <p className="text-[13px] font-medium text-[#111111] dark:text-white truncate">{user.email}</p>
                        <div className="flex flex-col gap-2 mt-2">
                          <p className="text-[11px] font-semibold text-blue-600">Balance: LKR {navBalance}</p>
                          <button
                            onClick={() => handleNavigation('/dashboard/wallet')}
                            className="flex items-center justify-center gap-1.5 w-full py-1.5 bg-[#F0F0F0] dark:bg-white/5 text-[#111111] dark:text-white text-[10px] font-semibold rounded-[8px] border border-[#E5E5E5] dark:border-white/10 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                          >
                            <Wallet size={12} /> View Wallet
                          </button>
                        </div>
                      </div>
                      <div className="py-1">
                        <Link to="/dashboard/home" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <LayoutGrid size={16} /> Dashboard
                        </Link>
                        <Link to="/dashboard/services" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <List size={16} /> Services
                        </Link>
                        <Link to="/dashboard/orders" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <History size={16} /> Orders
                        </Link>
                        <Link to="/dashboard/wallet" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <Wallet size={16} /> Wallet
                        </Link>
                        <Link to="/dashboard/tickets" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <Ticket size={16} /> Tickets
                        </Link>
                        <Link to="/dashboard/account" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <User size={16} /> Account
                        </Link>
                      </div>
                      <div className="border-t border-[#E5E5E5] dark:border-white/5 mt-1 pt-1">
                        <button onClick={handleSignOut} className="flex items-center gap-3 px-4 py-2.5 text-[14px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 w-full text-left transition-colors">
                          <LogOut size={16} /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <button onClick={onLoginClick} className="text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Log in</button>
                  <button onClick={onSignupClick} className="inline-flex items-center justify-center px-5 py-2 bg-blue-600 text-white font-semibold text-[14px] rounded-[10px] transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#1e40af] active:translate-y-0 active:shadow-[1px_1px_0px_#1e40af]">
                    Join
                  </button>
                </>
              )}
            </div>
            {/* Mobile Menu Button - Catalyst Style */}
            <div className="md:hidden flex items-center gap-2">
              <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-[#F0F0F0] dark:bg-white/5 border border-[#E5E5E5] dark:border-white/10 text-[#111111] dark:text-white hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all"
              >
                {isOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* Mobile Sidebar */}
      {mounted && (
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 bg-black/40 z-[150] md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            onClick={closeMobileMenu}
          />
          {/* Sidebar Drawer */}
          <div
            ref={sidebarRef}
            className={`fixed top-0 right-0 h-full w-[280px] bg-[#FAFAFA] dark:bg-[#020617] z-[160] md:hidden shadow-xl transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
          >
            {/* Header - Fixed at top */}
            <div className="px-5 py-6 border-b border-[#E5E5E5] dark:border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {!logoFailed ? (
                    <img
                      src={LOGO_URL}
                      alt="DzD Marketing"
                      className="h-7 w-auto"
                      onError={() => setLogoFailed(true)}
                    />
                  ) : (
                    <>
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                        <Zap size={16} fill="white" />
                      </div>
                      <span className="text-base font-extrabold text-[#111111] dark:text-white uppercase">DZD Marketing</span>
                    </>
                  )}
                </div>
                <button
                  onClick={closeMobileMenu}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-[10px] bg-[#F0F0F0] dark:bg-white/5 text-[#666666] dark:text-slate-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            {/* Scrollable Navigation Area */}
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <div className="mb-6">
                <p className="text-[11px] font-semibold text-[#999999] uppercase tracking-[0.06em] px-3 mb-2">General</p>
                <div className="space-y-0.5">
                  <NavItem icon={<Home size={16} />} label="Home" onClick={() => handleNavigation('/')} />
                  <NavItem icon={<Info size={16} />} label="About Us" onClick={() => handleNavigation('/about-us')} />
                  <NavItem icon={<Info size={16} />} label="Blogs" onClick={() => handleNavigation('/blogs')} />
                  <NavItem icon={<FileText size={16} />} label="Terms" onClick={() => handleNavigation('/terms-of-service')} />
                  <NavItem icon={<Shield size={16} />} label="Privacy" onClick={() => handleNavigation('/privacy-policy')} />
                  <NavItem icon={<Mail size={16} />} label="Contact" onClick={() => handleNavigation('/contact')} />
                  <NavItem icon={<Book size={16} />} label="How To Use" onClick={() => handleNavigation('/guaid')} />
                  <NavItem icon={<HelpCircle size={16} />} label="Support" onClick={() => handleNavigation('/support')} />
                  <NavItem icon={<BookOpen size={16} />} label="API" onClick={() => handleNavigation('/api')} />
                </div>
              </div>
              {user && (
                <div className="mb-6">
                  <p className="text-[11px] font-semibold text-[#999999] uppercase tracking-[0.06em] px-3 mb-2">Dashboard</p>
                  <div className="space-y-0.5">
                    <NavItem icon={<LayoutGrid size={16} />} label="Dashboard" onClick={() => handleNavigation('/dashboard/home')} />
                    <NavItem icon={<List size={16} />} label="Services" onClick={() => handleNavigation('/dashboard/services')} />
                    <NavItem icon={<History size={16} />} label="Orders" onClick={() => handleNavigation('/dashboard/orders')} />
                    <NavItem icon={<Wallet size={16} />} label="Wallet" onClick={() => handleNavigation('/dashboard/wallet')} />
                    <NavItem icon={<Ticket size={16} />} label="Tickets" onClick={() => handleNavigation('/dashboard/tickets')} />
                    <NavItem icon={<User size={16} />} label="Account" onClick={() => handleNavigation('/dashboard/account')} />
                  </div>
                </div>
              )}
            </div>
            {/* ACCOUNT SECTION */}
            <div className="border-t border-[#E5E5E5] dark:border-white/5 bg-[#F0F0F0] dark:bg-[#0a0f1c]">
              {user ? (
                <div className="p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-[10px] bg-blue-600 flex-shrink-0 flex items-center justify-center text-white font-bold text-sm">
                      {(user.fullName?.[0] || user.name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#111111] dark:text-white leading-tight">
                        {user.fullName || user.name || 'User'}
                      </p>
                      <p className="text-[11px] text-[#666666] dark:text-slate-400 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="relative p-[1px] rounded-[16px] overflow-hidden mb-4 bg-gradient-to-br from-blue-400/20 via-transparent to-blue-400/20">
                    <div className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-slate-900/10 p-3 rounded-[15px]">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Wallet size={14} className="text-blue-600" />
                          <span className="text-[10px] font-semibold text-[#666666] uppercase tracking-tight">Balance</span>
                        </div>
                        <div className="flex items-center gap-1 text-[8px] font-bold text-green-600 bg-green-100 dark:bg-green-950/30 px-1.5 py-0.5 rounded-full">
                          <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
                          LIVE
                        </div>
                      </div>
                      <p className="text-lg font-extrabold text-[#111111] dark:text-white mb-3">LKR {navBalance}</p>
                      <button
                        onClick={() => handleNavigation('/dashboard/wallet')}
                        className="w-full py-2 bg-blue-600 text-white rounded-[10px] text-[10px] font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all"
                      >
                        View Wallet <ArrowRight size={10} />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-[14px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-[10px] transition-colors"
                  >
                    <LogOut size={16} className="flex-shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="p-4">
                  <div className="space-y-2">
                    <button onClick={() => { onLoginClick(); closeMobileMenu(); }} className="w-full px-4 py-2.5 text-[14px] font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/30 rounded-[10px] hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors">Log in</button>
                    <button onClick={() => { onSignupClick(); closeMobileMenu(); }} className="w-full px-4 py-2.5 text-[14px] font-semibold text-white bg-blue-600 rounded-[10px] hover:bg-blue-700 transition-colors">Create Account</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
// Desktop Nav Link Component with Underline Effect
const NavLink = ({ href, label }: { href: string, label: string }) => {
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);
  return (
    <Link
      to={href}
      className="relative text-[#666666] dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors py-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {label}
      <span
        className={`absolute bottom-0 left-0 h-[2px] bg-blue-600 dark:bg-blue-400 transition-all duration-300 ${isHovered ? 'w-full' : 'w-0'
          }`}
      />
    </Link>
  );
};
const NavItem = ({ icon, label, onClick, badge }: any) => (
  <button onClick={onClick} className="w-full flex items-center justify-between px-3 py-2.5 text-[14px] font-medium text-[#666666] dark:text-slate-400 hover:text-[#111111] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-[10px] transition-colors">
    <span className="flex items-center gap-3">
      <span className="text-[#999999] dark:text-slate-500 flex-shrink-0">{icon}</span>
      <span className="text-left">{label}</span>
    </span>
    {badge && <span className="text-[8px] font-bold bg-[#E5E5E5] dark:bg-white/10 px-1.5 py-0.5 rounded-full flex-shrink-0">{badge}</span>}
  </button>
);
