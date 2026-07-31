import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Lock, User, Eye, EyeOff, Check, Zap, ArrowRight, X,
  Loader2, AlertCircle, CheckCircle, Info, Shield,
} from 'lucide-react';
import Turnstile from 'react-turnstile';
import { api } from './src/services/api';

declare global {
  interface Window { google?: any; }
}

type ToastType = 'success' | 'error' | 'info';
type ToastState = { message: string; type: ToastType } | null;

function Toast({ message, type, onClose }: { message: string; type: ToastType; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: { box: 'border-green-200 bg-green-50 dark:border-green-500/20 dark:bg-green-500/10', text: 'text-green-800 dark:text-green-300', icon: <CheckCircle className="text-green-500" size={20} /> },
    error: { box: 'border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/10', text: 'text-red-800 dark:text-red-300', icon: <AlertCircle className="text-red-500" size={20} /> },
    info: { box: 'border-blue-200 bg-blue-50 dark:border-blue-500/20 dark:bg-blue-500/10', text: 'text-blue-800 dark:text-blue-300', icon: <Info className="text-blue-500" size={20} /> },
  }[type];

  return (
    <div className={`fixed left-4 right-4 top-5 z-[9999] mx-auto max-w-sm rounded-2xl border shadow-xl sm:left-auto sm:right-6 sm:mx-0 ${styles.box}`}>
      <div className="flex items-start gap-3 p-4">
        <div className="mt-0.5 shrink-0">{styles.icon}</div>
        <p className={`min-w-0 flex-1 break-words text-sm font-bold ${styles.text}`}>{message}</p>
        <button type="button" onClick={onClose} className={`shrink-0 opacity-70 transition hover:opacity-100 ${styles.text}`} aria-label="Close notification"><X size={17} /></button>
      </div>
    </div>
  );
}

export default function SignupPage({ onSignup, onClose, onSwitchToLogin }: {
  onSignup: (user: any) => void;
  onClose: () => void;
  onSwitchToLogin: () => void;
}) {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const navigate = useNavigate();
  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const turnstileRef = useRef<any>(null);
  const captchaResolve = useRef<((token: string) => void) | null>(null);
  const captchaReject = useRef<((reason?: unknown) => void) | null>(null);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => script.remove();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const showToast = (message: string, type: ToastType) => setToast({ message, type });
  const hideToast = () => setToast(null);

  const getCaptchaToken = () => new Promise<string>((resolve, reject) => {
    if (!siteKey) {
      reject(new Error('CAPTCHA site key is missing.'));
      return;
    }
    captchaResolve.current = resolve;
    captchaReject.current = reject;
    setCaptchaError(false);
    turnstileRef.current?.reset?.();
    turnstileRef.current?.execute?.();
  });

  const verifyCaptcha = async (token: string) => {
    try {
      const response = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      return Boolean(data.success);
    } catch (error) {
      console.error('Captcha verification failed:', error);
      return false;
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (password !== confirmPassword) return showToast('Passwords do not match! Please check and try again.', 'error');
    if (!agreed) return showToast('Please accept the Terms of Service to proceed.', 'error');
    if (password.length < 6) return showToast('Password must be at least 6 characters long.', 'error');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return showToast('Username must be 3-20 characters and can only contain letters, numbers, and underscores.', 'error');

    setLoading(true);
    try {
      const token = await getCaptchaToken();
      if (!(await verifyCaptcha(token))) throw new Error('Security check failed. Please try again.');

      const response = await api.signup({ email, username, fullName, password });
      if (!response.success) throw new Error(response.message || 'Signup failed.');

      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      setSuccess(true);
      showToast('Account created successfully! Redirecting to login...', 'success');

      setTimeout(() => {
        onClose();
        onSwitchToLogin();
        setSuccess(false);
        setLoading(false);
      }, 2000);
    } catch (error: any) {
      showToast(error.message || 'Network error. Please check your connection.', 'error');
      setLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    setLoading(true);
    setToast(null);
    try {
      if (!window.google?.accounts?.oauth2) {
        showToast('Google sign-in is loading. Please try again in a moment.', 'error');
        setLoading(false);
        return;
      }

      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response: any) => {
          if (!response.code) {
            showToast('Google sign-up was cancelled.', 'info');
            setLoading(false);
            return;
          }
          try {
            const result = await api.googleAuth({ code: response.code, redirect_uri: 'postmessage' });
            if (!result.success) throw new Error(result.message || 'Google signup failed.');
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            onSignup(result.user);
            setSuccess(true);
            showToast('Google signup successful! Redirecting to dashboard...', 'success');
            setTimeout(() => {
              onClose();
              navigate('/dashboard/home');
              setSuccess(false);
              setLoading(false);
            }, 2000);
          } catch (error: any) {
            showToast(error.message || 'Google signup failed. Please try again.', 'error');
            setLoading(false);
          }
        },
        error_callback: () => {
          showToast('Google signup failed. Please try again.', 'error');
          setLoading(false);
        },
      });
      client.requestCode();
    } catch (error: any) {
      showToast(error.message || 'Google signup failed. Please try again.', 'error');
      setLoading(false);
    }
  };

  const inputClass = 'h-12 w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-white/10 dark:bg-[#292a2a] dark:text-white';
  const labelClass = 'mb-2 ml-1 block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';

  return (
    <>
      {toast && <Toast {...toast} onClose={hideToast} />}
      <div className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto bg-slate-950/70 p-0 backdrop-blur-md sm:items-center sm:p-5">
        <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
        <div className="relative my-0 flex min-h-screen w-full max-w-5xl overflow-hidden border border-slate-200/70 bg-white shadow-2xl shadow-blue-950/20 dark:border-white/10 dark:bg-[#212222] sm:my-5 sm:min-h-0 sm:rounded-[2rem]">
          <button type="button" onClick={onClose} className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/80 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/15" aria-label="Close"><X size={20} /></button>

          {/* ─── FORM SIDE — left side ───────────────────────────────────── */}
          <main className="relative flex w-full items-center justify-center overflow-hidden bg-slate-50 p-6 dark:bg-[#212222] sm:p-10 lg:w-7/12 lg:p-14">
            <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="relative z-10 w-full max-w-md py-8 lg:py-0">
              
              {/* Mobile Header - Blue Theme */}
              <div className="mb-8 flex flex-col items-center justify-center gap-2 lg:hidden">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-xl shadow-blue-600/30">
                  <Zap size={22} fill="white" />
                </div>
                <div className="text-center">
                  <h3 className="text-2xl font-black text-white tracking-tight">
                    DzD <span className="text-blue-400">Cloud</span>
                  </h3>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300/60">
                    Create your account
                  </p>
                </div>
              </div>

              {/* Desktop Header */}
              <div className="mb-8 hidden text-center lg:block lg:text-left">
                <h2 className="mb-2 text-4xl font-black tracking-tight text-slate-900 dark:text-white">Create Account</h2>
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-slate-500 dark:text-slate-400">Join the elite marketing ecosystem</p>
              </div>

              {/* ─── Mobile Theme - Blue Background ──────────────────────── */}
              <div className="lg:hidden">
                {/* Mobile Blue Theme - Form Container */}
                <div className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-[#0a1628] p-6 shadow-2xl shadow-blue-900/30">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3">
                      <label>
                        <span className={`${labelClass} text-blue-300/80`}>Full Name</span>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300/50" size={18} />
                          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className="h-11 w-full rounded-xl border border-blue-400/20 bg-white/10 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-blue-200/40 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
                        </div>
                      </label>
                      <label>
                        <span className={`${labelClass} text-blue-300/80`}>Username</span>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-blue-300/50">@</span>
                          <input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" className="h-11 w-full rounded-xl border border-blue-400/20 bg-white/10 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-blue-200/40 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
                        </div>
                      </label>
                    </div>
                    
                    <label>
                      <span className={`${labelClass} text-blue-300/80`}>Email Address</span>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300/50" size={18} />
                        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="mail@example.com" className="h-11 w-full rounded-xl border border-blue-400/20 bg-white/10 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-blue-200/40 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
                      </div>
                    </label>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label>
                        <span className={`${labelClass} text-blue-300/80`}>Password</span>
                        <div className="relative">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300/50" size={18} />
                          <input required type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-11 w-full rounded-xl border border-blue-400/20 bg-white/10 pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-blue-200/40 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
                          <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-300/50 hover:text-blue-300">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                        </div>
                      </label>
                      <label>
                        <span className={`${labelClass} text-blue-300/80`}>Confirm Password</span>
                        <div className="relative">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300/50" size={18} />
                          <input required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className={`h-11 w-full rounded-xl border ${confirmPassword && password !== confirmPassword ? 'border-red-400/50 bg-red-500/10' : 'border-blue-400/20 bg-white/10'} pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-blue-200/40 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30`} />
                        </div>
                        {confirmPassword && password !== confirmPassword && <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-red-400">Passwords do not match</p>}
                      </label>
                    </div>

                    {/* Invisible CAPTCHA */}
                    <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
                      <Turnstile ref={turnstileRef} sitekey={siteKey} execution="execute" appearance="execute" onVerify={(token) => captchaResolve.current?.(token)} onExpire={() => captchaReject.current?.(new Error('Security check expired.'))} onError={() => { setCaptchaError(true); captchaReject.current?.(new Error('Security check failed.')); }} />
                    </div>

                    <button type="button" onClick={() => setAgreed((v) => !v)} className="flex w-full items-center gap-3 py-1 text-left">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${agreed ? 'border-blue-400 bg-blue-500' : 'border-blue-400/30 bg-white/5'}`}>
                        {agreed && <Check size={13} className="text-white" strokeWidth={4} />}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300/60">
                        Accept <span className="text-blue-400">Terms of Service</span>
                      </span>
                    </button>

                    <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-xs font-black uppercase tracking-[.18em] text-white shadow-xl shadow-blue-500/30 transition hover:from-blue-600 hover:to-blue-700 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-70">
                      {loading ? <Loader2 className="animate-spin" size={18} /> : <><Shield size={16} /> Create Account <ArrowRight size={16} /></>}
                    </button>
                  </form>

                  <div className="relative my-5 flex items-center">
                    <div className="w-full border-t border-blue-400/20" />
                    <span className="absolute left-1/2 -translate-x-1/2 bg-gradient-to-br from-blue-950 via-blue-900 to-[#0a1628] px-4 text-[10px] font-black uppercase tracking-[.2em] text-blue-300/40">or</span>
                  </div>

                  <button type="button" onClick={handleGoogleSignup} disabled={loading} className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-blue-400/20 bg-white/5 font-bold text-white transition hover:bg-white/10 disabled:opacity-70">
                    <span className="text-xl font-black text-blue-400">G</span> Sign up with Google
                  </button>

                  <p className="mt-6 text-center text-[10px] font-bold uppercase tracking-widest text-blue-300/50">
                    Already have an account?{' '}
                    <button type="button" onClick={onSwitchToLogin} className="font-black text-blue-400 hover:underline">
                      LOGIN
                    </button>
                  </p>
                </div>
              </div>

              {/* ─── Desktop Form (unchanged) ────────────────────────────── */}
              <div className="hidden lg:block">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label><span className={labelClass}>Full Name</span><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Name" className={`${inputClass} pl-11 pr-4`} /></div></label>
                    <label><span className={labelClass}>Username</span><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">@</span><input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" className={`${inputClass} pl-10 pr-4`} /></div></label>
                  </div>
                  <label><span className={labelClass}>Email Address</span><div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="mail@example.com" className={`${inputClass} pl-11 pr-4`} /></div></label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label><span className={labelClass}>Password</span><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input required type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={`${inputClass} pl-11 pr-11`} /><button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-500">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
                    <label><span className={labelClass}>Confirm Password</span><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className={`${inputClass} pl-11 pr-4 ${confirmPassword && password !== confirmPassword ? 'border-red-400 bg-red-50 dark:bg-red-500/10' : ''}`} /></div>{confirmPassword && password !== confirmPassword && <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-red-500">Passwords do not match</p>}</label>
                  </div>

                  <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true"><Turnstile ref={turnstileRef} sitekey={siteKey} execution="execute" appearance="execute" onVerify={(token) => captchaResolve.current?.(token)} onExpire={() => captchaReject.current?.(new Error('Security check expired.'))} onError={() => { setCaptchaError(true); captchaReject.current?.(new Error('Security check failed.')); }} /></div>

                  <button type="button" onClick={() => setAgreed((v) => !v)} className="flex w-full items-center gap-3 py-1 text-left"><span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${agreed ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white dark:border-white/20 dark:bg-[#292a2a]'}`}>{agreed && <Check size={13} className="text-white" strokeWidth={4} />}</span><span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Accept <span className="text-blue-600">Terms of Service</span></span></button>
                  <button type="submit" disabled={loading} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-black uppercase tracking-[.18em] text-white shadow-xl shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-70">{loading ? <Loader2 className="animate-spin" size={20} /> : <><Shield size={17} /> Create Account <ArrowRight size={17} /></>}</button>
                </form>

                <div className="relative my-7 flex items-center"><div className="w-full border-t border-slate-200 dark:border-white/10" /><span className="absolute left-1/2 -translate-x-1/2 bg-slate-50 px-4 text-[10px] font-black uppercase tracking-[.2em] text-slate-400 dark:bg-[#212222]">or</span></div>
                <button type="button" onClick={handleGoogleSignup} disabled={loading} className="flex h-14 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-70 dark:border-white/10 dark:bg-[#292a2a] dark:text-white dark:hover:bg-[#303232]"><span className="text-xl font-black text-blue-500">G</span> Sign up with Google</button>
                <p className="mt-8 text-center text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Already have an account? <button type="button" onClick={onSwitchToLogin} className="font-black text-blue-600 hover:underline">LOGIN</button></p>
              </div>

            </div>
          </main>

          {/* ─── DETAILS SIDE — right side (Desktop only) ──────────────── */}
          <aside className="relative hidden w-5/12 overflow-hidden bg-gradient-to-br from-blue-950 via-slate-950 to-[#212222] p-14 lg:flex lg:flex-col lg:justify-center">
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" /><div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="relative z-10"><div className="mb-14 flex items-center gap-3 text-2xl font-black uppercase tracking-tight text-white"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/40"><Zap size={26} fill="white" /></div>DzD <span className="text-blue-400">Cloud</span></div><h1 className="mb-10 text-5xl font-black leading-[1.05] tracking-tight text-white">Elevate your<br />social presence<br /><span className="text-blue-400">instantly.</span></h1><div className="space-y-5 text-[10px] font-black uppercase tracking-[.2em] text-slate-400">{['Instant Delivery', '24/7 Support', 'Secure Payments'].map((item) => <div key={item} className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-lg border border-blue-400/20 bg-blue-400/10 text-blue-400"><Check size={14} /></span>{item}</div>)}</div></div>
          </aside>
        </div>
      </div>

      {success && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-5 backdrop-blur-xl"><div className="w-full max-w-sm rounded-[2rem] border border-white/20 bg-white/10 p-10 text-center shadow-2xl shadow-blue-600/30"><div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-600 text-white shadow-xl shadow-blue-600/50"><Check size={40} strokeWidth={3} /></div><h3 className="text-2xl font-black uppercase tracking-tight text-white">Congratulations!</h3><p className="mt-3 text-sm font-bold uppercase tracking-[.15em] text-blue-200">Account created successfully!</p><div className="mx-auto mt-7 h-10 w-10 animate-spin rounded-full border-4 border-blue-400/20 border-t-blue-400" /></div></div>}
    </>
  );
}
