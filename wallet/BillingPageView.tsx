import React, { useState, useEffect } from 'react';
import { 
  CreditCard, Upload, Landmark, Smartphone, ShieldCheck, FileText,
  AlertCircle, Wallet as WalletIcon, History, MessageSquare, 
  ArrowUpRight, Clock, CheckCircle2, Copy, Check, Bell, X, Trash2,
  Activity, Users, QrCode
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import emailjs from '@emailjs/browser';

interface EmailResponse {
  success: boolean;
  message: string;
  messageId?: string;
  error?: string;
  details?: string;
}

const WORKER_URL = import.meta.env.VITE_WORKER_URL;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL;
const CUSTOMER_WORKER_URL = import.meta.env.VITE_CUSTOMER_WORKER_URL;

export default function BillingPageView({ user: propUser }: any) {
  const navigate = useNavigate();
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  
  const [amount, setAmount] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedBOC, setCopiedBOC] = useState(false);
  const [copiedPayId, setCopiedPayId] = useState(false);
  const [copiedEzCash, setCopiedEzCash] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'binance' | 'bank' | 'lankaqr' | 'ezcash'>('binance');
  const [userBalance, setUserBalance] = useState({ total_balance: "0.00", pending_balance: "0.00" });
  
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [clearedNotifications, setClearedNotifications] = useState<string[]>([]);
  const [toast, setToast] = useState<{ show: boolean, msg: string, type: 'success' | 'error' }>({
    show: false, msg: '', type: 'success'
  });

  const [isAddingToCRM, setIsAddingToCRM] = useState(false);
  const [crmStatus, setCrmStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showHeader, setShowHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [lkrRate, setLkrRate] = useState<number>(310);
  const [rateLoading, setRateLoading] = useState(true);

  // ─── Auth using localStorage ──────────────────────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      try {
        const userData = JSON.parse(storedUser);
        setCurrentUser(userData);
      } catch (error) {
        console.error('Error parsing user data:', error);
        setCurrentUser(null);
        navigate('/');
      }
    } else {
      setCurrentUser(null);
      navigate('/');
    }
    setLoadingUser(false);
  }, [navigate]);

  useEffect(() => {
    if (propUser && !currentUser) {
      setCurrentUser(propUser);
    }
  }, [propUser, currentUser]);

  useEffect(() => {
    if (currentUser?.uid) {
      const saved = localStorage.getItem(`cleared_notifs_${currentUser?.uid}`);
      if (saved) setClearedNotifications(JSON.parse(saved));
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser?.uid) {
      fetchBalance(currentUser.uid);
      fetchHistory(currentUser.uid);
      addUserToCRM();
    }
  }, [currentUser, clearedNotifications]);

  // ─── Live LKR/USD exchange rate ──────────────────────────────────────────
  useEffect(() => {
    const fetchRate = async () => {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!res.ok) throw new Error('Rate fetch failed');
        const data = await res.json();
        if (data?.rates?.LKR) {
          setLkrRate(Math.round(data.rates.LKR * 100) / 100);
        }
      } catch {
        // silently keep default fallback rate of 310
      } finally {
        setRateLoading(false);
      }
    };
    fetchRate();
  }, []);

  // ─── UI Scroll Logic ─────────────────────────────────────────────────────
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 80) {
        setShowHeader(false);
      } else {
        setShowHeader(true);
      }
      setLastScrollY(currentScrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  const showNotification = (msg: string, type: 'success' | 'error') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  const fetchBalance = async (uid: string) => {
    try {
      const response = await fetch(`${WORKER_URL}/get-balance?userId=${uid}`);
      const data = await response.json();
      setUserBalance({
        total_balance: parseFloat(data.total_balance || 0).toFixed(2),
        pending_balance: parseFloat(data.pending_balance || 0).toFixed(2)
      });
    } catch (error) { console.error("Balance fetch error:", error); }
  };

  const fetchHistory = async (uid: string) => {
    try {
      const response = await fetch(`${WORKER_URL}/get-history?userId=${uid}`);
      const data = await response.json();
      setHistory(data);
      const alerts = data.filter((item: any) => 
        (item.status === 'approved' || item.status === 'rejected') && 
        !clearedNotifications.includes(item.id || item.created_at)
      );
      setNotifications(alerts);
    } catch (error) { console.error("History fetch error:", error); }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyToClipboardBOC = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBOC(true);
    setTimeout(() => setCopiedBOC(false), 2000);
  };

  const copyPayId = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPayId(true);
    setTimeout(() => setCopiedPayId(false), 2000);
  };

  const copyEzCash = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEzCash(true);
    setTimeout(() => setCopiedEzCash(false), 2000);
  };

  const clearAll = () => {
    if (!currentUser?.uid) return;
    const allIds = notifications.map(n => n.id || n.created_at);
    const newClearedList = [...clearedNotifications, ...allIds];
    setClearedNotifications(newClearedList);
    localStorage.setItem(`cleared_notifs_${currentUser?.uid}`, JSON.stringify(newClearedList));
    setNotifications([]);
    setShowNotifications(false);
  };

  // ─── Email Sending Logic ──────────────────────────────────────────────────
  const sendAdminEmail = async (userName: string, userEmail: string, depositAmount: string) => {
    try {
      const templateParams = {
        admin_email: ADMIN_EMAIL,
        user_name: userName,
        user_email: userEmail,
        amount: depositAmount,
        date: new Date().toLocaleString(),
      };

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        EMAILJS_PUBLIC_KEY
      );
      console.log("Admin notified via EmailJS");
    } catch (error) {
      console.error("Email notification error:", error);
    }
  };

  const sendCustomerThankYouEmail = async (
    userEmail: string, 
    userName: string, 
    amount: string, 
    depositId?: string | number
  ): Promise<void> => {
    try {
      const response = await fetch('/api/send-customer-thankyou.ts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: userEmail,
          user_name: userName,
          amount: amount,
          deposit_id: depositId,
          transaction_id: `DEP-${Date.now()}`,
          deposit_date: new Date().toISOString()
        })
      });

      const data: EmailResponse = await response.json();
      
      if (response.ok) {
        console.log('✅ Customer thank you email sent:', data.message);
      } else {
        console.error('❌ Failed to send customer email:', data.error || data.details);
      }
    } catch (error) {
      console.error('❌ Error sending customer email:', error);
    }
  };

  // ─── CRM Integration ──────────────────────────────────────────────────────
  const addUserToCRM = async () => {
    if (!currentUser?.uid || !currentUser?.email) return;
    
    if (isAddingToCRM) return;
    
    setIsAddingToCRM(true);
    
    try {
      const response = await fetch(`${CUSTOMER_WORKER_URL}/api/customers/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: currentUser.uid,
          email: currentUser.email,
          username: currentUser.username || currentUser.email?.split('@')[0] || 'Unknown',
          display_name: currentUser.fullName || currentUser.displayName || '',
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        console.log('✅ Customer added to CRM:', data.message);
        setCrmStatus('success');
      } else {
        console.error('❌ CRM error:', data.error);
        setCrmStatus('error');
      }
    } catch (error) {
      console.error('❌ Failed to add user to CRM:', error);
      setCrmStatus('error');
    } finally {
      setIsAddingToCRM(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !currentUser) return showNotification("Please select a receipt.", "error");
    
    setUploading(true);
    const formData = new FormData();
    const userName = currentUser.fullName || currentUser.username || currentUser.email?.split('@')[0] || "Unknown";
    
    formData.append("userId", currentUser.uid);
    formData.append("email", currentUser.email || "no-email");
    formData.append("username", userName); 
    formData.append("amount", amount);
    formData.append("receipt", selectedFile);

    try {
      const response = await fetch(`${WORKER_URL}/submit-deposit`, { method: "POST", body: formData });
      
      if (response.ok) {
        await sendAdminEmail(userName, currentUser.email || "N/A", amount);
        
        let depositId = null;
        try {
          const crmResponse = await fetch(`${CUSTOMER_WORKER_URL}/api/deposits/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: currentUser.uid,
              email: currentUser.email,
              username: userName,
              amount: parseFloat(amount),
              transaction_id: `DEP-${Date.now()}`,
              receipt_url: selectedFile.name
            })
          });
          
          const crmData = await crmResponse.json();
          if (crmResponse.ok) {
            console.log('✅ Deposit recorded in CRM:', crmData.deposit);
            depositId = crmData.deposit?.id;
            
            await sendCustomerThankYouEmail(
              currentUser.email || "",
              userName,
              amount,
              depositId
            );
          } else {
            console.error('❌ CRM deposit error:', crmData.error);
          }
        } catch (crmError) {
          console.error('Failed to record deposit in CRM:', crmError);
        }
        
        showNotification("Deposit submitted for verification successfully!", "success");
        setAmount(''); 
        setSelectedFile(null); 
        fetchBalance(currentUser.uid);
        fetchHistory(currentUser.uid);
      } else {
        showNotification("Submission failed. Please try again.", "error");
      }
    } catch (error) { 
      showNotification("A network error occurred!", "error");
    } finally { setUploading(false); }
  };

  // ─── Loading State ────────────────────────────────────────────────────────
  if (loadingUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">LOADING USER DATA...</p>
        </div>
      </div>
    );
  }

  // ─── Not Logged In State ──────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] p-12 border border-slate-200 dark:border-white/5 max-w-md">
          <ShieldCheck size={48} className="mx-auto text-blue-500 mb-4" />
          <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">Authentication Required</h2>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Please sign in to access your wallet</p>
          <button 
            onClick={() => navigate('/')}
            className="px-8 py-4 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative animate-fade-in pb-32">
      <style>{`
        @keyframes cryptoFloat {
          0%   { transform: translateY(0px) rotate(0deg); }
          50%  { transform: translateY(-10px) rotate(0.5deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes cryptoOrb1 {
          from { transform: translate(0, 0) scale(1); }
          to   { transform: translate(30px, 20px) scale(1.2); }
        }
        @keyframes neonPulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 10px rgba(240,185,11,0.5), 0 0 30px rgba(240,185,11,0.2); }
          50%      { opacity: 0.85; box-shadow: 0 0 20px rgba(240,185,11,0.8), 0 0 50px rgba(240,185,11,0.3); }
        }
        @keyframes neonPulseEmerald {
          0%, 100% { opacity: 1; box-shadow: 0 0 10px rgba(16,185,129,0.5), 0 0 30px rgba(16,185,129,0.2); }
          50%      { opacity: 0.85; box-shadow: 0 0 20px rgba(16,185,129,0.8), 0 0 50px rgba(16,185,129,0.3); }
        }
        @keyframes scanLine {
          0%   { top: 0%; opacity: 0.8; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes gridShimmer {
          0%   { background-position: 0% 0%; }
          100% { background-position: 100% 100%; }
        }
      `}</style>
      {/* ─── TOAST SYSTEM ──────────────────────────────────────────────────── */}
      {toast.show && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[250] w-[90%] max-w-md">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-top duration-300 ${
            toast.type === 'success' ? 'bg-emerald-500 border-emerald-400 text-white' : 'bg-red-500 border-red-400 text-white'
          }`}>
            {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-tight">System Alert</p>
              <p className="text-[11px] font-bold opacity-90 leading-tight">{toast.msg}</p>
            </div>
            <button onClick={() => setToast(prev => ({ ...prev, show: false }))} className="p-1 hover:bg-black/10 rounded-lg">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ─── NOTIFICATIONS MODAL ──────────────────────────────────────────── */}
      {showNotifications && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-md bg-white dark:bg-[#0f172a] rounded-[2.5rem] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 dark:border-white/5 flex justify-between items-center bg-slate-50 dark:bg-white/5">
              <h4 className="text-[10px] font-black uppercase tracking-widest dark:text-white flex items-center gap-2">
                <Bell size={16} className="text-blue-500" /> System_Alerts
              </h4>
              <div className="flex items-center gap-4">
                <button onClick={clearAll} className="text-[9px] font-black uppercase text-red-500 flex items-center gap-1 hover:opacity-80 transition-opacity">
                  <Trash2 size={12}/> Clear All
                </button>
                <button onClick={() => setShowNotifications(false)} className="p-1.5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full transition-colors">
                  <X size={18} className="dark:text-white" />
                </button>
              </div>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="py-20 text-center text-slate-400 text-[9px] font-bold uppercase tracking-widest">No New Alerts</div>
              ) : (
                notifications.map((n, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                    <div className="flex gap-4">
                      <div className={`p-2 rounded-xl shrink-0 ${n.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                        {n.status === 'approved' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="text-[10px] font-black dark:text-white uppercase tracking-tight">Deposit {n.status}</p>
                          <p className="text-[8px] font-bold text-slate-400">{new Date(n.created_at).toLocaleDateString()}</p>
                        </div>
                        <p className="text-sm font-black text-slate-600 dark:text-slate-300 mt-1">LKR {parseFloat(n.amount).toFixed(2)}</p>
                        {n.status === 'rejected' && n.reason && (
                          <div className="mt-2 p-2 rounded-lg bg-red-500/5 border border-red-500/10">
                            <p className="text-[9px] font-bold text-red-500/80 uppercase mb-0.5 tracking-tighter">Admin Reason:</p>
                            <p className="text-[10px] font-bold text-slate-500 leading-tight italic">"{n.reason}"</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t border-slate-100 dark:border-white/5">
              <button onClick={() => setShowNotifications(false)} className="w-full py-3 bg-slate-100 dark:bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 transition-all">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TRANSACTION HISTORY MODAL ────────────────────────────────────── */}
      {showHistory && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="w-full max-w-2xl bg-white dark:bg-[#0f172a] rounded-[2.5rem] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 dark:border-white/5 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-widest dark:text-white flex items-center gap-2">
                <History size={18} className="text-blue-500" /> Transaction History
              </h3>
              <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-colors">
                <X size={20} className="dark:text-white" />
              </button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {history.length === 0 ? (
                <div className="py-20 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">No transactions found</div>
              ) : (
                <div className="space-y-3">
                  {history.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          item.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500' : 
                          item.status === 'rejected' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'
                        }`}>
                          {item.status === 'approved' ? <CheckCircle2 size={18}/> : item.status === 'rejected' ? <X size={18}/> : <Clock size={18}/>}
                        </div>
                        <div>
                          <p className="text-[11px] font-black dark:text-white uppercase">LKR {parseFloat(item.amount).toFixed(2)}</p>
                          <p className="text-[9px] font-bold text-slate-500 uppercase">{new Date(item.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className={`text-[8px] font-black uppercase px-3 py-1 rounded-full border ${
                        item.status === 'approved' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 
                        item.status === 'rejected' ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── HEADER SECTION ────────────────────────────────────────────────── */}
      <div 
        className={`-mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 pt-6 md:pt-8 pb-6 bg-[#fcfdfe] dark:bg-[#020617] border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300 ${
          showHeader ? 'translate-y-0 opacity-100 relative' : '-translate-y-full opacity-0 pointer-events-none absolute'
        }`}
      >
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter leading-none flex items-center gap-3">
                <WalletIcon className="text-blue-600" size={32} />
                Wallet Section
              </h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.3em] text-[9px] mt-1.5 flex items-center gap-2">
                <Activity size={10} className="text-blue-500 animate-pulse" />
                Balance & Transaction Hub
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowHistory(true)}
                className="hidden md:flex items-center gap-2 px-5 py-3 bg-white dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-blue-500 transition-all shadow-sm active:scale-95 text-[9px] font-black uppercase tracking-widest"
              >
                <History size={14} /> History
              </button>

              <button
                onClick={() => navigate('/support')}
                className="hidden md:flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
                <MessageSquare size={14} /> Support
              </button>
              
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative p-3 rounded-xl transition-all border shrink-0 flex items-center justify-center ${
                  showNotifications ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10 hover:border-blue-500'
                }`}
              >
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-[#0f172a] animate-pulse"></span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── STICKY HEADER WHEN SCROLLED ──────────────────────────────────── */}
      {!showHeader && (
        <div className="sticky top-0 z-40 -mx-4 md:-mx-8 lg:-mx-12 px-4 md:px-8 lg:px-12 py-3 bg-[#fcfdfe]/95 dark:bg-[#020617]/95 backdrop-blur-2xl border-b border-slate-200 dark:border-white/5 shadow-sm transition-all duration-300">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3">
              <WalletIcon size={16} className="text-blue-500" />
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-white">
                Financial Core
              </p>
              {notifications.length > 0 && (
                <span className="ml-auto flex items-center gap-1 text-[8px] font-black text-red-500">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
                  {notifications.length} Alert{notifications.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT ──────────────────────────────────────────────────── */}
      <div className="mt-1.5 pt-1.5">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex md:hidden items-center gap-3">
            <button 
              onClick={() => setShowHistory(true)}
              className="flex-1 flex items-center justify-center gap-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-4 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-white/10 transition-all active:scale-95"
            >
              <History size={14} /> History
            </button>
            <button 
              onClick={() => navigate('/support')}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all">
              <MessageSquare size={14} /> Support
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {/* Total Balance Card */}
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 to-blue-700 p-8 text-white shadow-xl shadow-blue-600/20">
              <div className="relative z-10">
                <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70 mb-1">Available Credits</p>
                <h3 className="text-4xl font-black tracking-tighter tabular-nums flex items-baseline gap-2">
                  <span className="text-lg opacity-60">LKR</span> {userBalance.total_balance}
                </h3>
              </div>
              <WalletIcon size={120} className="absolute -right-6 -bottom-6 opacity-10 rotate-12" />
            </div>
            
            {/* Pending Balance Card */}
            <div className="rounded-[2rem] bg-white dark:bg-[#0f172a]/40 p-8 border border-slate-200 dark:border-white/5">
              <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.2em] mb-1">In Verification</p>
              <h3 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter tabular-nums">
                LKR {userBalance.pending_balance}
              </h3>
              <div className="mt-4 flex items-center gap-2">
                <div className="h-1.5 flex-1 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full bg-amber-500 transition-all duration-1000 ${parseFloat(userBalance.pending_balance) > 0 ? 'w-1/3 animate-pulse' : 'w-0'}`}></div>
                </div>
                <span className="text-[8px] font-black uppercase text-amber-500 tracking-tighter">Processing</span>
              </div>
            </div>
          </div>

          {/* ─── PAYMENT METHOD CHOOSE SELECTOR ────────────────────────────── */}
          <div className="flex justify-center my-4">
            <div className="flex flex-col sm:flex-row p-1 bg-white dark:bg-[#0f172a]/80 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-white/5 shadow-xl max-w-2xl w-full gap-1 sm:gap-0">
              <button 
                type="button"
                onClick={() => setPaymentMethod('binance')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  paymentMethod === 'binance' 
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/20' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold'
                }`}
              >
                <Smartphone size={14} /> Binance Pay
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod('lankaqr')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  paymentMethod === 'lankaqr' 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold'
                }`}
              >
                <QrCode size={14} /> Lanka QR Pay
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod('ezcash')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  paymentMethod === 'ezcash' 
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-500/20' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold'
                }`}
              >
                <Smartphone size={14} /> Ez Cash
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod('bank')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  paymentMethod === 'bank' 
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-600/20' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold'
                }`}
              >
                <Landmark size={14} /> Bank Transfer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* ── LEFT SIDE: Payment details ────────────────────────────────── */}
            <div className="lg:col-span-5 space-y-6">
              {paymentMethod === 'binance' && (
                /* Binance Pay Section */
                <div className="relative">
                  <div style={{
                    position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', borderRadius: '2.5rem'
                  }}>
                    <div style={{
                      position: 'absolute', top: '-40px', left: '10%', width: '300px', height: '300px',
                      background: 'radial-gradient(circle, rgba(240,185,11,0.15) 0%, transparent 70%)',
                      filter: 'blur(40px)', animation: 'cryptoOrb1 6s ease-in-out infinite alternate'
                    }} />
                  </div>

                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1 font-mono mb-4 flex items-center gap-2">
                    <span style={{ color: '#F0B90B' }}>◈</span> CRYPTO PAY — BINANCE
                  </h3>

                  <div className="flex flex-col gap-5">
                    <div
                      style={{
                        background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(10,16,32,0.98) 100%)',
                        border: '1px solid rgba(240,185,11,0.35)',
                        borderRadius: '2rem',
                        padding: '1.5rem',
                        boxShadow: '0 0 0 1px rgba(240,185,11,0.1), 0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{
                        position: 'absolute', inset: 0,
                        backgroundImage: 'linear-gradient(rgba(240,185,11,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(240,185,11,0.04) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                        animation: 'gridShimmer 20s linear infinite',
                        pointerEvents: 'none'
                      }} />

                      {[['top-3 left-3 border-t border-l', 'rounded-tl-lg'], ['top-3 right-3 border-t border-r', 'rounded-tr-lg'], ['bottom-3 left-3 border-b border-l', 'rounded-bl-lg'], ['bottom-3 right-3 border-b border-r', 'rounded-br-lg']].map(([pos], i) => (
                        <div key={i} className={`absolute ${pos} w-5 h-5`} style={{ borderColor: 'rgba(240,185,11,0.6)', borderWidth: '2px', borderStyle: 'solid', borderRadius: '3px' }} />
                      ))}

                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div style={{
                              width: '28px', height: '28px', borderRadius: '8px',
                              background: 'linear-gradient(135deg, #F0B90B, #FCD535)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: '0 0 12px rgba(240,185,11,0.5)'
                            }}>
                              <span style={{ fontSize: '14px', fontWeight: 900, color: '#000' }}>B</span>
                            </div>
                            <div>
                              <p style={{ fontSize: '10px', fontWeight: 900, color: '#F0B90B', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Binance Pay</p>
                              <p style={{ fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan to Pay</p>
                            </div>
                          </div>
                          <div style={{
                            fontSize: '7px', fontWeight: 900, color: '#10B981',
                            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
                            borderRadius: '999px', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.1em',
                            animation: 'neonPulse 2s ease-in-out infinite'
                          }}>
                            ● LIVE
                          </div>
                        </div>

                        <div style={{
                          position: 'relative',
                          background: '#fff',
                          borderRadius: '1.25rem',
                          padding: '12px',
                          boxShadow: '0 0 30px rgba(240,185,11,0.2), 0 0 0 1px rgba(240,185,11,0.15)',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            position: 'absolute', left: 0, right: 0, height: '2px',
                            background: 'linear-gradient(90deg, transparent, rgba(240,185,11,0.8), transparent)',
                            animation: 'scanLine 2.5s linear infinite',
                            pointerEvents: 'none', zIndex: 10
                          }} />
                          <img
                            src="/binance-qr.png"
                            alt="Binance Pay QR Code"
                            style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '0.75rem' }}
                          />
                        </div>

                        <p style={{ textAlign: 'center', fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.35)', marginTop: '10px', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                          Open Binance → Pay → Scan
                        </p>
                      </div>
                    </div>

                    <div style={{
                      background: 'rgba(15,23,42,0.5)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '1rem',
                      padding: '1.25rem 1.5rem'
                    }}>
                      <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(240,185,11,0.6)', textTransform: 'uppercase', letterSpacing: '0.25em', marginBottom: '10px' }}>Binance Pay ID</p>
                      <div className="flex items-center justify-between gap-3" style={{ flexWrap: 'wrap' }}>
                        <p style={{
                          fontFamily: 'monospace',
                          fontSize: '38px',
                          fontWeight: 900,
                          color: '#F0B90B',
                          letterSpacing: '0.08em',
                          lineHeight: 1
                        }}>1239104509</p>
                        <button
                          type="button"
                          onClick={() => copyPayId('1239104509')}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '8px 18px', borderRadius: '10px', cursor: 'pointer',
                            background: copiedPayId ? 'rgba(16,185,129,0.2)' : 'rgba(240,185,11,0.15)',
                            color: copiedPayId ? '#10B981' : '#F0B90B',
                            fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em',
                            transition: 'all 0.2s',
                            border: copiedPayId ? '1px solid rgba(16,185,129,0.35)' : '1px solid rgba(240,185,11,0.3)',
                            flexShrink: 0
                          }}
                        >
                          {copiedPayId ? <Check size={14} /> : <Copy size={14} />}
                          {copiedPayId ? 'Copied!' : 'Copy ID'}
                        </button>
                      </div>
                      <p style={{ fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.35)', marginTop: '10px', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Open Binance → Pay → Enter ID manually</p>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'lankaqr' && (
                /* Lanka QR Pay Section */
                <div className="relative">
                  <div style={{
                    position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', borderRadius: '2.5rem'
                  }}>
                    <div style={{
                      position: 'absolute', top: '-40px', left: '10%', width: '300px', height: '300px',
                      background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)',
                      filter: 'blur(40px)', animation: 'cryptoOrb1 6s ease-in-out infinite alternate'
                    }} />
                  </div>

                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1 font-mono mb-4 flex items-center gap-2">
                    <span style={{ color: '#10B981' }}>◈</span> LANKA QR PAY
                  </h3>

                  <div className="flex flex-col gap-5">
                    <div
                      style={{
                        background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(10,16,32,0.98) 100%)',
                        border: '1px solid rgba(16,185,129,0.35)',
                        borderRadius: '2rem',
                        padding: '1.5rem',
                        boxShadow: '0 0 0 1px rgba(16,185,129,0.1), 0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{
                        position: 'absolute', inset: 0,
                        backgroundImage: 'linear-gradient(rgba(16,185,129,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.04) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                        animation: 'gridShimmer 20s linear infinite',
                        pointerEvents: 'none'
                      }} />

                      {[['top-3 left-3 border-t border-l', 'rounded-tl-lg'], ['top-3 right-3 border-t border-r', 'rounded-tr-lg'], ['bottom-3 left-3 border-b border-l', 'rounded-bl-lg'], ['bottom-3 right-3 border-b border-r', 'rounded-br-lg']].map(([pos], i) => (
                        <div key={i} className={`absolute ${pos} w-5 h-5`} style={{ borderColor: 'rgba(16,185,129,0.6)', borderWidth: '2px', borderStyle: 'solid', borderRadius: '3px' }} />
                      ))}

                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div style={{
                              width: '28px', height: '28px', borderRadius: '8px',
                              background: 'linear-gradient(135deg, #10B981, #059669)',
                              display: 'flex', alignItems: 'center', justify: 'center',
                              boxShadow: '0 0 12px rgba(16,185,129,0.5)'
                            }}>
                              <QrCode size={14} className="text-white" />
                            </div>
                            <div>
                              <p style={{ fontSize: '10px', fontWeight: 900, color: '#10B981', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Lanka QR</p>
                              <p style={{ fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan to Pay</p>
                            </div>
                          </div>
                          <div style={{
                            fontSize: '7px', fontWeight: 900, color: '#10B981',
                            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
                            borderRadius: '999px', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.1em',
                            animation: 'neonPulseEmerald 2s ease-in-out infinite'
                          }}>
                            ● LIVE
                          </div>
                        </div>

                        <div style={{
                          position: 'relative',
                          background: '#fff',
                          borderRadius: '1.25rem',
                          padding: '12px',
                          boxShadow: '0 0 30px rgba(16,185,129,0.2), 0 0 0 1px rgba(16,185,129,0.15)',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            position: 'absolute', left: 0, right: 0, height: '2px',
                            background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.8), transparent)',
                            animation: 'scanLine 2.5s linear infinite',
                            pointerEvents: 'none', zIndex: 10
                          }} />
                          <img
                            src="https://plain-apac-prod-public.komododecks.com/202608/18/YFWSmDgBNeKi34sg8cgf/image.jpg"
                            alt="Lanka QR Code"
                            style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '0.75rem' }}
                          />
                        </div>

                        <p style={{ textAlign: 'center', fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.35)', marginTop: '10px', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                          Open Bank App → scan & pay
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'ezcash' && (
                /* Ez Cash Pay Section */
                <div className="relative">
                  <div style={{
                    position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', borderRadius: '2.5rem'
                  }}>
                    <div style={{
                      position: 'absolute', top: '-40px', left: '10%', width: '300px', height: '300px',
                      background: 'radial-gradient(circle, rgba(225,29,72,0.15) 0%, transparent 70%)',
                      filter: 'blur(40px)', animation: 'cryptoOrb1 6s ease-in-out infinite alternate'
                    }} />
                  </div>

                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1 font-mono mb-4 flex items-center gap-2">
                    <span style={{ color: '#E11D48' }}>◈</span> EZ CASH PAY
                  </h3>

                  <div className="flex flex-col gap-5">
                    <div
                      style={{
                        background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(10,16,32,0.98) 100%)',
                        border: '1px solid rgba(225,29,72,0.35)',
                        borderRadius: '2rem',
                        padding: '1.5rem',
                        boxShadow: '0 0 0 1px rgba(225,29,72,0.1), 0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{
                        position: 'absolute', inset: 0,
                        backgroundImage: 'linear-gradient(rgba(225,29,72,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(225,29,72,0.04) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                        animation: 'gridShimmer 20s linear infinite',
                        pointerEvents: 'none'
                      }} />

                      {[['top-3 left-3 border-t border-l', 'rounded-tl-lg'], ['top-3 right-3 border-t border-r', 'rounded-tr-lg'], ['bottom-3 left-3 border-b border-l', 'rounded-bl-lg'], ['bottom-3 right-3 border-b border-r', 'rounded-br-lg']].map(([pos], i) => (
                        <div key={i} className={`absolute ${pos} w-5 h-5`} style={{ borderColor: 'rgba(225,29,72,0.6)', borderWidth: '2px', borderStyle: 'solid', borderRadius: '3px' }} />
                      ))}

                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div style={{
                              width: '32px', height: '32px', borderRadius: '10px',
                              background: 'linear-gradient(135deg, #E11D48, #BE123C)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: '0 0 12px rgba(225,29,72,0.5)'
                            }}>
                              <Smartphone size={16} className="text-white" />
                            </div>
                            <div>
                              <p style={{ fontSize: '10px', fontWeight: 900, color: '#E11D48', letterSpacing: '0.1em', textTransform: 'uppercase' }}>eZ Cash</p>
                              <p style={{ fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Dialog / Mobitel / Hutch / Airtel</p>
                            </div>
                          </div>
                          <div style={{
                            fontSize: '7px', fontWeight: 900, color: '#E11D48',
                            background: 'rgba(225,29,72,0.1)', border: '1px solid rgba(225,29,72,0.3)',
                            borderRadius: '999px', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.1em',
                            animation: 'neonPulse 2s ease-in-out infinite'
                          }}>
                            ● LIVE
                          </div>
                        </div>

                        <div style={{
                          background: 'rgba(15,23,42,0.6)',
                          border: '1px solid rgba(225,29,72,0.2)',
                          borderRadius: '1.25rem',
                          padding: '1.25rem'
                        }}>
                          <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(225,29,72,0.7)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '8px' }}>Ez Cash Mobile Number</p>
                          <div className="flex items-center justify-between gap-3" style={{ flexWrap: 'wrap' }}>
                            <p style={{
                              fontFamily: 'monospace',
                              fontSize: '32px',
                              fontWeight: 900,
                              color: '#F43F5E',
                              letterSpacing: '0.08em',
                              lineHeight: 1
                            }}>0766247995</p>
                            <button
                              type="button"
                              onClick={() => copyEzCash('0766247995')}
                              style={{
                                display: 'flex', alignItems: 'center', gap: '6px',
                                padding: '8px 18px', borderRadius: '10px', cursor: 'pointer',
                                background: copiedEzCash ? 'rgba(16,185,129,0.2)' : 'rgba(225,29,72,0.15)',
                                color: copiedEzCash ? '#10B981' : '#F43F5E',
                                fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em',
                                transition: 'all 0.2s',
                                border: copiedEzCash ? '1px solid rgba(16,185,129,0.35)' : '1px solid rgba(225,29,72,0.3)',
                                flexShrink: 0
                              }}
                            >
                              {copiedEzCash ? <Check size={14} /> : <Copy size={14} />}
                              {copiedEzCash ? 'Copied!' : 'Copy Number'}
                            </button>
                          </div>
                        </div>

                        <p style={{ textAlign: 'center', fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.35)', marginTop: '12px', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                          Dial *111# or use eZ Cash App → Send Money to 0766247995
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'bank' && (
                /* Bank Cards */
                <>
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1 font-mono flex items-center gap-2">
                    <span className="text-blue-500">◈</span> BANK DETAILS
                  </h3>
                  
                  {/* Sampath Bank Card */}
                  <div className="bg-white dark:bg-[#0f172a]/40 rounded-3xl p-6 border border-slate-200 dark:border-white/5">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-28 h-16 bg-white rounded-xl flex items-center justify-center border border-slate-100 dark:border-white/10 overflow-hidden p-2">
                        <img src="https://www.image2url.com/r2/default/images/1779297542817-2529bd3f-9fad-4000-90f8-aa1216cd9b39.png" alt="Sampath Bank" className="w-full h-full object-contain" />
                      </div>
                      <button 
                        type="button"
                        onClick={() => copyToClipboard(`Bank: Sampath Bank\nAccount Name: M.D.C Dissanayaka\nAccount Number: 106455193809\nBranch: Kegalle`)} 
                        className="flex items-center gap-1.5 px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-all"
                      >
                        {copied ? <><Check size={16} className="text-green-500" /><span className="text-[9px] font-black text-green-500 uppercase">Copied!</span></> : <><Copy size={16} className="text-slate-400" /><span className="text-[9px] font-black text-slate-400 uppercase">Copy</span></>}
                      </button>
                    </div>
                    
                    <div className="space-y-1 mb-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Bank Name</p>
                      <p className="text-sm font-black text-slate-900 dark:text-white uppercase">Sampath Bank</p>
                    </div>
                    
                    <div className="space-y-1 mb-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Account Name</p>
                      <p className="text-sm font-black text-slate-900 dark:text-white uppercase">M.D.C Dissanayaka</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Account Number</p>
                        <h4 className="text-lg font-mono font-black text-blue-500 tracking-wider">1064 5519 3809</h4>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Branch</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white uppercase">Kegalle</p>
                      </div>
                    </div>
                  </div>

                  {/* BOC Bank Card */}
                  <div className="bg-white dark:bg-[#0f172a]/40 rounded-3xl p-6 border border-slate-200 dark:border-white/5">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-28 h-16 bg-white rounded-xl flex items-center justify-center border border-slate-100 dark:border-white/10 overflow-hidden p-2">
                        <img src="https://www.image2url.com/r2/default/images/1779297483061-98efb023-11c7-4b4f-bb6a-2487805e75b3.png" alt="Bank of Ceylon" className="w-full h-full object-contain" />
                      </div>
                      <button 
                        type="button"
                        onClick={() => copyToClipboardBOC(`Bank: Bank of Ceylon (BOC)\nAccount Name: M A S M Aadil\nAccount Number: 96486039\nBranch: Paragahadeniya`)} 
                        className="flex items-center gap-1.5 px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-all"
                      >
                        {copiedBOC ? <><Check size={16} className="text-green-500" /><span className="text-[9px] font-black text-green-500 uppercase">Copied!</span></> : <><Copy size={16} className="text-slate-400" /><span className="text-[9px] font-black text-slate-400 uppercase">Copy</span></>}
                      </button>
                    </div>

                    <div className="space-y-1 mb-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Bank Name</p>
                      <p className="text-sm font-black text-slate-900 dark:text-white uppercase">Bank of Ceylon (BOC)</p>
                    </div>

                    <div className="space-y-1 mb-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Account Name</p>
                      <p className="text-sm font-black text-slate-900 dark:text-white uppercase">M A S M Aadil</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Account Number</p>
                        <h4 className="text-lg font-mono font-black text-emerald-500 tracking-wider">9648 6039</h4>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Branch</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white uppercase">Paragahadeniya</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ── RIGHT SIDE: Instructions + Deposit Form ──────────────────── */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Contextual instruction block */}
              {paymentMethod === 'binance' && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(10,16,32,0.9) 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '1.75rem',
                  padding: '1.5rem'
                }}>
                  <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '1rem' }}>How it works (Binance Pay)</p>
                  {[
                    { step: '01', icon: <Smartphone size={15} />, title: 'Open Binance App', desc: 'Launch Binance app and open Pay section' },
                    { step: '02', icon: <CreditCard size={15} />, title: 'Scan QR or Pay ID', desc: 'Scan QR code on left or enter Pay ID: 1239104509' },
                    { step: '03', icon: <ArrowUpRight size={15} />, title: 'Send USDT', desc: 'Send USDT equivalent of your LKR credit amount' },
                    { step: '04', icon: <Upload size={15} />, title: 'Upload Receipt', desc: 'Enter matching LKR amount below and upload confirmation screenshot' },
                  ].map(({ step, icon, title, desc }) => (
                    <div key={step} className="flex gap-4" style={{ marginBottom: '0.75rem', position: 'relative' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: '30px', height: '30px', borderRadius: '10px', flexShrink: 0,
                          background: 'rgba(240,185,11,0.1)', border: '1px solid rgba(240,185,11,0.25)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F0B90B'
                        }}>{icon}</div>
                        {step !== '04' && <div style={{ width: '1px', flex: 1, minHeight: '10px', background: 'linear-gradient(180deg, rgba(240,185,11,0.25), transparent)', marginTop: '4px' }} />}
                      </div>
                      <div style={{ paddingTop: '2px' }}>
                        <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
                        <p style={{ fontSize: '8px', fontWeight: 600, color: 'rgba(255,255,255,0.35)' }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {paymentMethod === 'lankaqr' && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(10,16,32,0.9) 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '1.75rem',
                  padding: '1.5rem'
                }}>
                  <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '1rem' }}>How it works (Lanka QR Pay)</p>
                  {[
                    { step: '01', icon: <Smartphone size={15} />, title: 'Open Bank App', desc: 'Launch FriMi, Genie, Flash, Solo, Pay+ or any Sri Lankan banking app' },
                    { step: '02', icon: <QrCode size={15} />, title: 'Scan QR Code', desc: 'Scan the QR code displayed on the left' },
                    { step: '03', icon: <ArrowUpRight size={15} />, title: 'Confirm & Transfer', desc: 'Enter/confirm payment amount in LKR and complete the transfer' },
                    { step: '04', icon: <Upload size={15} />, title: 'Upload Slip', desc: 'Enter the exact LKR amount below and upload your transaction slip/screenshot' },
                  ].map(({ step, icon, title, desc }) => (
                    <div key={step} className="flex gap-4" style={{ marginBottom: '0.75rem', position: 'relative' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: '30px', height: '30px', borderRadius: '10px', flexShrink: 0,
                          background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981'
                        }}>{icon}</div>
                        {step !== '04' && <div style={{ width: '1px', flex: 1, minHeight: '10px', background: 'linear-gradient(180deg, rgba(16,185,129,0.25), transparent)', marginTop: '4px' }} />}
                      </div>
                      <div style={{ paddingTop: '2px' }}>
                        <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
                        <p style={{ fontSize: '8px', fontWeight: 600, color: 'rgba(255,255,255,0.35)' }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {paymentMethod === 'ezcash' && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(10,16,32,0.9) 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '1.75rem',
                  padding: '1.5rem'
                }}>
                  <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '1rem' }}>How it works (Ez Cash)</p>
                  {[
                    { step: '01', icon: <Smartphone size={15} />, title: 'Open eZ Cash App or Dial *111#', desc: 'Open the eZ Cash app on your smartphone or dial *111# on your phone keyboard' },
                    { step: '02', icon: <CreditCard size={15} />, title: 'Select Send Money', desc: 'Choose Send Money or Merchant Transfer option' },
                    { step: '03', icon: <ArrowUpRight size={15} />, title: 'Enter Number: 0766247995', desc: 'Enter mobile number 0766247995, enter the LKR amount, and enter PIN to send' },
                    { step: '04', icon: <Upload size={15} />, title: 'Upload Receipt / SMS', desc: 'Enter the exact LKR amount below and upload screenshot of transaction SMS or app receipt' },
                  ].map(({ step, icon, title, desc }) => (
                    <div key={step} className="flex gap-4" style={{ marginBottom: '0.75rem', position: 'relative' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: '30px', height: '30px', borderRadius: '10px', flexShrink: 0,
                          background: 'rgba(225,29,72,0.1)', border: '1px solid rgba(225,29,72,0.25)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#E11D48'
                        }}>{icon}</div>
                        {step !== '04' && <div style={{ width: '1px', flex: 1, minHeight: '10px', background: 'linear-gradient(180deg, rgba(225,29,72,0.25), transparent)', marginTop: '4px' }} />}
                      </div>
                      <div style={{ paddingTop: '2px' }}>
                        <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
                        <p style={{ fontSize: '8px', fontWeight: 600, color: 'rgba(255,255,255,0.35)' }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {paymentMethod === 'bank' && (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(10,16,32,0.9) 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '1.75rem',
                  padding: '1.5rem'
                }}>
                  <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '1rem' }}>How it works (Bank Transfer)</p>
                  {[
                    { step: '01', icon: <Landmark size={15} />, title: 'Transfer Funds', desc: 'Transfer the LKR amount to one of our bank accounts listed on the left' },
                    { step: '02', icon: <FileText size={15} />, title: 'Save Receipt', desc: 'Get a clear PDF or image receipt/slip of the bank transfer' },
                    { step: '03', icon: <Upload size={15} />, title: 'Upload Here', desc: 'Enter the exact LKR amount and upload your transaction receipt below' },
                  ].map(({ step, icon, title, desc }) => (
                    <div key={step} className="flex gap-4" style={{ marginBottom: '0.75rem', position: 'relative' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: '30px', height: '30px', borderRadius: '10px', flexShrink: 0,
                          background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3B82F6'
                        }}>{icon}</div>
                        {step !== '03' && <div style={{ width: '1px', flex: 1, minHeight: '10px', background: 'linear-gradient(180deg, rgba(59,130,246,0.25), transparent)', marginTop: '4px' }} />}
                      </div>
                      <div style={{ paddingTop: '2px' }}>
                        <p style={{ fontSize: '9px', fontWeight: 900, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
                        <p style={{ fontSize: '8px', fontWeight: 600, color: 'rgba(255,255,255,0.35)' }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Deposit Form Card */}
              <div className="bg-white dark:bg-[#0f172a]/40 rounded-[2.5rem] p-6 md:p-8 border border-slate-200 dark:border-white/5 shadow-sm">
                <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-6 flex items-center gap-2 font-mono uppercase">
                  <ArrowUpRight size={18} className={paymentMethod === 'binance' ? 'text-amber-500' : paymentMethod === 'lankaqr' ? 'text-emerald-500' : paymentMethod === 'ezcash' ? 'text-rose-500' : 'text-blue-500'} /> 
                  UPLOAD RECEIPT ({paymentMethod === 'binance' ? 'Binance' : paymentMethod === 'lankaqr' ? 'Lanka QR' : paymentMethod === 'ezcash' ? 'Ez Cash' : 'Bank'})
                </h3>

                <form onSubmit={handleUpload} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-slate-400 ml-1 tracking-widest">
                      {paymentMethod === 'binance' ? 'Amount to Credit (LKR Equivalent)' : 'Amount Sent (LKR)'}
                    </label>
                    <div className="relative">
                      <input 
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/5 rounded-xl py-4 px-5 text-lg font-black text-slate-900 dark:text-white focus:ring-2 ring-blue-500/20 outline-none pl-14"
                        placeholder="0.00"
                        required
                      />
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-500 font-black text-[10px] border-r border-slate-200 dark:border-white/10 pr-3">LKR</span>
                    </div>
                    {paymentMethod === 'binance' && amount && !isNaN(parseFloat(amount)) && parseFloat(amount) > 0 && (
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '10px',
                        marginTop: '10px',
                        background: 'linear-gradient(135deg, rgba(240,185,11,0.08) 0%, rgba(240,185,11,0.04) 100%)',
                        border: '1px solid rgba(240,185,11,0.25)',
                        borderRadius: '12px',
                        padding: '10px 16px'
                      }}>
                        <div style={{
                          width: '28px', height: '28px', borderRadius: '8px', flexShrink: 0,
                          background: 'linear-gradient(135deg, #F0B90B, #FCD535)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                          <span style={{ fontSize: '13px', fontWeight: 900, color: '#000' }}>B</span>
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '8px', fontWeight: 900, color: 'rgba(240,185,11,0.6)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>Send this amount in Binance Pay</p>
                          <p style={{ fontSize: '22px', fontWeight: 900, fontFamily: 'monospace', color: '#F0B90B', lineHeight: 1.2, textShadow: '0 0 12px rgba(240,185,11,0.4)' }}>
                            {rateLoading ? '...' : (parseFloat(amount) / lkrRate).toFixed(2)} <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(240,185,11,0.7)' }}>USDT</span>
                          </p>
                          <p style={{ fontSize: '7px', fontWeight: 700, color: 'rgba(255,255,255,0.3)', marginTop: '2px' }}>
                            {rateLoading ? 'Fetching live rate…' : `Live rate: 1 USD ≈ ${lkrRate} LKR · Updated on load`}
                          </p>
                        </div>
                      </div>
                    )}
                    <p style={{ fontSize: '8px', fontWeight: 700, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginLeft: '4px', marginTop: '6px' }}>
                      {paymentMethod === 'binance' 
                        ? 'Enter the LKR amount you want to credit — USDT equivalent shown above.' 
                        : paymentMethod === 'lankaqr'
                        ? 'Enter the exact LKR amount paid via Lanka QR.'
                        : paymentMethod === 'ezcash'
                        ? 'Enter the exact LKR amount transferred via Ez Cash.'
                        : 'Enter the exact LKR amount specified on your bank transfer slip.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-slate-400 ml-1 tracking-widest font-mono">Upload_Slip_Screenshot</label>
                    <label className="flex flex-col items-center justify-center w-full min-h-[140px] border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50 dark:bg-black/10 cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5 transition-all p-4 text-center">
                      {selectedFile ? (
                        <div className="text-blue-500 font-black text-[9px] uppercase flex items-center gap-2">
                          <CheckCircle2 size={16} /> {selectedFile.name.substring(0, 20)}
                        </div>
                      ) : (
                        <>
                          <Upload size={20} className="text-slate-400 mb-1" />
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Select Image</span>
                        </>
                      )}
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)} required />
                    </label>
                  </div>

                  <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-xl flex items-start gap-3">
                    <AlertCircle className="text-amber-500 shrink-0" size={16} />
                    <p className="text-[9px] font-bold text-slate-500 uppercase leading-relaxed">
                      Verification takes 15-30 mins. False uploads lead to termination.
                    </p>
                  </div>

                  <button 
                    disabled={uploading}
                    className={`w-full text-white py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-70 flex items-center justify-center min-h-[56px] ${
                      paymentMethod === 'binance' 
                        ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20' 
                        : paymentMethod === 'lankaqr'
                        ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20'
                        : paymentMethod === 'ezcash'
                        ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                        : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                    }`}
                  >
                    {uploading ? "SYNCING..." : "UPLOAD RECEIPT"}
                  </button>
                </form>
              </div>

            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
