import { clearSupportSession } from './src/dzd-widget/widget/support-session';
import React, { useState, useEffect } from 'react';
const AdminTickets = React.lazy(() => import('./Tickets'));
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import LandingPage from './LandingPage';
import LoginPage from './LoginPage';
import SignupPage from './SignupPage';
import DashboardPage from './DashboardPage';
import OnboardingPage from './OnboardingPage';
import ForgotPasswordPage from './ForgotPasswordPage';
import SupportView from './Support';
import HowToUseView from './HowToUseView';
import ArticleView from './ArticleView';
import CategoryView from './CategoryView';
import WalletPage from './wallet/BillingPageView';
import ContactPage from './Contact';
import TermsofServicePage from './TermsofService';
import AboutUsPage from './AboutUs';
import PrivacyPolicyPage from './PrivacyPolicy';
const DzdSupportWidget = React.lazy(() => import('./components/DzdSupportWidget'));
import PricingPage from './PricingPage';
import Footer from './Footer';
import Maintain from './Maintenance.tsx' 
import WhatsAppPopup from './WhatsAppPopup';
import CheckoutPage from './CheckoutPage';
import CookieBanner from './CookieBanner';
import HowToUseView2 from './HowToUse';
import WhatsAppCollectPopup from './Whatsappcollectpopup';
import PromoPopup from './PromoPopup';
import SlUpdatePopup from './SlUpdatePopup';
import ApiPage from './ApiPage';
import AccountPage from './AccountPage.tsx';
import NotFoundPage from './NotFoundPage';
import BlogsPage from './BlogsPage';
import SnowEffect from './components/SnowEffect';

// ─── Protected Route Component ──────────────────────────────────────────
const ProtectedRoute = ({ children, user }: { children: React.ReactNode, user: any }) => {
  const location = useLocation();
  
  if (!user) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }
  
  return <>{children}</>;
};

const LoadingSpinner = () => {
  return (
    <>
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 2s linear infinite;
        }
        .animation-delay-150 {
          animation-delay: 150ms;
        }
        .animation-delay-300 {
          animation-delay: 300ms;
        }
        @keyframes pulse-premium {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
        }
        .animate-pulse-premium {
          animation: pulse-premium 2s ease-in-out infinite;
        }
      `}</style>

      <div className="fixed inset-0 bg-[#0a0a0a] z-[9999] flex items-center justify-center">
        <div className="relative">
          <div className="w-32 h-32 rounded-full border-2 border-transparent border-t-blue-500 border-r-purple-500 animate-spin-slow"></div>
          <div className="absolute inset-2 w-28 h-28 rounded-full border-2 border-transparent border-b-purple-500 border-l-pink-500 animate-spin-slow animation-delay-150"></div>
          <div className="absolute inset-4 w-24 h-24 rounded-full border-2 border-transparent border-t-pink-500 border-r-blue-500 animate-spin-slow animation-delay-300"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full animate-pulse-premium"></div>
          </div>
        </div>
      </div>
    </>
  );
};

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });
    
    setTimeout(() => {
      document.querySelectorAll('.overflow-y-auto, .no-scrollbar').forEach(el => {
        el.scrollTo({
          top: 0,
          behavior: 'instant'
        });
      });
    }, 50);
  }, [pathname]);

  return null;
}

function useNavigationLoader(delay = 300) {
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), delay);
    return () => clearTimeout(timer);
  }, [location.pathname, delay]);

  return loading;
}

export default function App() {
  const MAINTENANCE_MODE = false;
  const [theme, setTheme] = useState('dark');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  if (MAINTENANCE_MODE) {
    return <Maintain />;
  }
  
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);

  useEffect(() => {
    const expired = () => {
      clearSupportSession();
      setUser(null);
      setShowLogin(true);
    };
    const syncSession = (event: StorageEvent) => {
      if (event.key === 'token' && !event.newValue) expired();
    };
    window.addEventListener('customer-session-expired', expired);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener('customer-session-expired', expired);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  // ── Check auth from localStorage (MySQL auth) ────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
      } catch (error) {
        console.error('Error parsing user data:', error);
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
  }, []);

  useEffect(() => {
    if (showLogin || showSignup) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }
  }, [showLogin, showSignup]);

//----------------------start dev block----------------------
useEffect(() => {
  const mobileWidthQuery = window.matchMedia('(max-width: 768px)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
  const isMobileView = () => mobileWidthQuery.matches || coarsePointerQuery.matches;

  const handleContextMenu = (e: MouseEvent) => e.preventDefault();
  const handleKeyDown = (e: KeyboardEvent) => {
    if (
      e.key === 'F12' ||
      (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
      (e.ctrlKey && e.key === 'U')
    ) {
      e.preventDefault();
    }
  };

  const showBlockedImage = () => {
    if (document.body.id !== 'blocked-screen') {
      document.body.id = 'blocked-screen';
      document.body.innerHTML = `
        <div style="background:#000; height:100vh; width:100vw; display:flex; align-items:center; justify-content:center; position:fixed; top:0; left:0; z-index:9999999;">
          <img src="https://raw.githubusercontent.com/Akashkavindu/MINI-BOT-SOURCE/refs/heads/main/middle-finger.jpg" style="width:100%; height:100%; object-fit:contain;" />
        </div>
      `;
    }
  };

  const checkDevTools = () => {
    const startTime = performance.now();
    debugger;

    const endTime = performance.now();

    if (endTime - startTime > 100) {
      showBlockedImage();
    }
  };

  let interval: ReturnType<typeof setInterval> | null = null;
  let active = false;

  const enableBlock = () => {
    if (active) return;
    active = true;
    interval = setInterval(checkDevTools, 1000);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
  };

  const disableBlock = () => {
    if (!active) return;
    active = false;
    document.removeEventListener('contextmenu', handleContextMenu);
    document.removeEventListener('keydown', handleKeyDown);
    if (interval !== null) {
      clearInterval(interval);
      interval = null;
    }
  };

  const syncDevBlock = () => {
    if (isMobileView()) {
      disableBlock();
    } else {
      enableBlock();
    }
  };

  syncDevBlock();
  mobileWidthQuery.addEventListener('change', syncDevBlock);
  coarsePointerQuery.addEventListener('change', syncDevBlock);

  return () => {
    mobileWidthQuery.removeEventListener('change', syncDevBlock);
    coarsePointerQuery.removeEventListener('change', syncDevBlock);
    disableBlock();
  };
}, []);
//----------------------end dev block----------------------

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleAuth = (u: any) => {
    clearSupportSession();
    setUser(u);
    setShowLogin(false);
    setShowSignup(false);
  };

  const handleLogout = async () => {
    clearSupportSession();
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  const handleOnboardingComplete = (data: any) => {
    const updatedUser = { ...user, ...data, onboarded: true };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const openLogin = () => { setShowLogin(true); setShowSignup(false); };
  const openSignup = () => { setShowSignup(true); setShowLogin(false); };
  const closeModals = () => { setShowLogin(false); setShowSignup(false); };

  if (loading) {
    return <LoadingSpinner />;
  }

  const AppContent = () => {
    const navigationLoading = useNavigationLoader(500);
    const location = useLocation();
    
    const hideFooter = location.pathname.startsWith('/dashboard');
    const whatsappChannelLink = "https://whatsapp.com/channel/0029VbBSLK7CRs1j1WRhuv1w";

    return (
      <>
        <ScrollToTop />
        <SnowEffect theme={theme} />
        {navigationLoading && <LoadingSpinner />}
        
        <div className={`min-h-screen transition-colors duration-200 ${theme === 'dark' ? 'dark bg-dark' : 'bg-slate-50'}`}>
          <Navbar
            theme={theme}
            toggleTheme={toggleTheme}
            user={user}
            onLogout={handleLogout}
            onLoginClick={openLogin}
            onSignupClick={openSignup}
          />

          <main className={`selection-blue transition-all duration-300 ${(showLogin || showSignup) ? 'blur-[8px] scale-[0.99] opacity-50 pointer-events-none' : ''}`}>
            <Routes>
              <Route path="/admin/tickets" element={<React.Suspense fallback={<p>Loading…</p>}><AdminTickets adminPage /></React.Suspense>} />
              <Route path="/" element={<LandingPage onSignupClick={openSignup} onLoginClick={openLogin} />} />
              <Route path="/onboarding" element={<OnboardingPage user={user} onComplete={handleOnboardingComplete} />} />
              
              {/* Protected Dashboard Routes */}
              <Route path="/dashboard/*" element={
                <ProtectedRoute user={user}>
                  <DashboardPage user={user} />
                </ProtectedRoute>
              } />
              
              
              <Route path="/forgot" element={<ForgotPasswordPage onSignupClick={openSignup} />} />
              <Route path="/support" element={<SupportView />} />
              <Route path="/support/how-to-use" element={<HowToUseView />} />
              <Route path="/support/article/:slug" element={<ArticleView />} />
              <Route path="/support/category/:categorySlug" element={<CategoryView />} />
              <Route path="/wallet" element={<WalletPage user={user} />} />
              <Route path="/guaid" element={<HowToUseView user={user} />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/terms-of-service" element={<TermsofServicePage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/about-us" element={<AboutUsPage onSignupClick={openSignup} />} />
              <Route path="/pricing" element={<PricingPage onSignupClick={openSignup} />} />
              <Route path="/api" element={<ApiPage />} />
              <Route path="/maintain" element={<Maintain />} />
              <Route path="/dashboard/checkout/:transactionId?" element={<CheckoutPage />} />
              <Route path="/login" element={<LoginPage onLogin={handleAuth} onClose={() => {}} onSwitchToSignup={openSignup} />} />
              <Route path="*" element={<NotFoundPage />} />
              <Route path="/blogs" element={<BlogsPage view="home" />} />
              <Route path="/blogs/search" element={<BlogsPage view="search" />} />
              <Route path="/blogs/tag/:tag" element={<BlogsPage view="tag" />} />
              <Route path="/blogs/author/:authorSlug" element={<BlogsPage view="author" />} />
              <Route path="/blogs/:slug" element={<BlogsPage view="post" />} />
            </Routes>
          </main>

          {import.meta.env.VITE_DZD_SUPPORT_ENABLED === "true" && <React.Suspense fallback={null}><DzdSupportWidget user={user} /></React.Suspense>}
          <WhatsAppPopup
  whatsappLink="https://whatsapp.com/channel/0029VbBSLK7CRs1j1WRhuv1w"
  memberCount="2.4k"
  subtitle="Exclusive deals & updates"
/>
          <CookieBanner/>
          
          {!hideFooter && <Footer user={user} onSignupClick={openSignup} />}

          {showLogin && (
            <LoginPage onLogin={handleAuth} onClose={closeModals} onSwitchToSignup={openSignup} />
          )}
          {showSignup && (
            <SignupPage onSignup={handleAuth} onClose={closeModals} onSwitchToLogin={openLogin} />
          )}
          <WhatsAppCollectPopup user={user} />
          <PromoPopup />
          {/* 🇱🇰 SL Audience launch poster — once per visit, image only */}
          <SlUpdatePopup user={user} />
        </div>
      </>
    );
  };

  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
