import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Lock, User, Eye, EyeOff, Check, ArrowRight, X,
  Loader2, AlertCircle, CheckCircle, Info, TrendingUp, Users, Clock, Instagram, Music2
} from 'lucide-react';
import Turnstile from 'react-turnstile';
import { api } from './src/services/api';

const LOGO_URL = '/dzd-logo.png';

type ToastType = 'success' | 'error' | 'info';
type ToastState = { message: string; type: ToastType } | null;

function Toast({ message, type, onClose }: { message: string; type: ToastType; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: { box: 'border-green-200 bg-green-50', text: 'text-green-800', icon: <CheckCircle className="text-green-500 shrink-0" size={18} /> },
    error: { box: 'border-red-200 bg-red-50', text: 'text-red-800', icon: <AlertCircle className="text-red-500 shrink-0" size={18} /> },
    info: { box: 'border-blue-200 bg-blue-50', text: 'text-blue-800', icon: <Info className="text-blue-500 shrink-0" size={18} /> },
  }[type];

  return (
    <div className={`fixed left-4 right-4 top-5 z-[9999] mx-auto max-w-sm rounded-2xl border shadow-xl ${styles.box}`}>
      <div className="flex items-start gap-3 p-3.5">
        <div className="mt-0.5">{styles.icon}</div>
        <p className={`min-w-0 flex-1 break-words text-xs font-semibold ${styles.text}`}>{message}</p>
        <button type="button" onClick={onClose} className={`shrink-0 opacity-70 transition hover:opacity-100 ${styles.text}`} aria-label="Close">
          <X size={16} />
        </button>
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
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const navigate = useNavigate();
  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const turnstileRef = useRef<any>(null);

  // Lock body scroll when modal is open and restore on unmount
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  const handleClose = () => {
    if (typeof onClose === 'function') {
      onClose();
    } else {
      navigate('/');
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && handleClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const showToast = (message: string, type: ToastType) => setToast({ message, type });
  const hideToast = () => setToast(null);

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
    if (!captchaToken) {
      setErrorState('Please complete the security check');
      return;
    }
    if (password !== confirmPassword) return showToast('Passwords do not match! Please check and try again.', 'error');
    if (!agreed) return showToast('Please accept the Terms of Service to proceed.', 'error');
    if (password.length < 6) return showToast('Password must be at least 6 characters long.', 'error');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return showToast('Username must be 3-20 characters (letters, numbers, underscores only).', 'error');

    setLoading(true);
    try {
      const isValidCaptcha = await verifyCaptcha(captchaToken);
      if (!isValidCaptcha) {
        throw new Error('Security check failed. Please try again.');
      }

      const response = await api.signup({ email, username, fullName, password });
      if (!response.success) throw new Error(response.message || 'Signup failed.');

      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      setSuccess(true);
      showToast('Account created successfully! Redirecting...', 'success');
      setTimeout(() => {
        handleClose();
        navigate('/dashboard');
      }, 1500);
    } catch (error: any) {
      showToast(error.message || 'Network error. Please check your connection.', 'error');
      setLoading(false);
    }
  };

  const setErrorState = (msg: string) => {
    setCaptchaError(true);
    showToast(msg, 'error');
  };

  const onCaptchaVerify = (token: string) => {
    setCaptchaToken(token);
    setCaptchaError(false);
  };

  const onCaptchaExpire = () => setCaptchaToken(null);
  const handleCaptchaError = () => {
    setCaptchaError(true);
    showToast('Security check failed. Please try again.', 'error');
  };

  const handleGoogleSignup = () => {
    setGoogleLoading(true);
    setToast(null);
    try {
      if (!window.google?.accounts?.oauth2) {
        showToast('Google sign-in is loading. Please try again in a moment.', 'error');
        setGoogleLoading(false);
        return;
      }
      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response: any) => {
          if (!response.code) {
            showToast('Google sign-up was cancelled.', 'info');
            setGoogleLoading(false);
            return;
          }
          try {
            const result = await api.googleAuth({ code: response.code, redirect_uri: 'postmessage' });
            if (!result.success) throw new Error(result.message || 'Google signup failed.');

            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            if (onSignup) onSignup(result.user);
            setSuccess(true);
            showToast('Google signup successful! Redirecting...', 'success');
            setTimeout(() => {
              handleClose();
              navigate('/dashboard');
            }, 1500);
          } catch (error: any) {
            showToast(error.message || 'Google signup failed. Please try again.', 'error');
            setGoogleLoading(false);
          }
        },
        error_callback: () => {
          showToast('Google signup failed. Please try again.', 'error');
          setGoogleLoading(false);
        },
      });
      client.requestCode();
    } catch (error: any) {
      showToast(error.message || 'Google signup failed. Please try again.', 'error');
      setGoogleLoading(false);
    }
  };

  return (
    <>
      {toast && <Toast {...toast} onClose={hideToast} />}
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-[#050a1a]/80 backdrop-blur-md overflow-hidden">
        <div className="fixed inset-0 cursor-pointer" onClick={handleClose} aria-hidden="true" />
        
        {/* Modal Container */}
        <div className="relative w-full max-w-[440px] lg:max-w-5xl bg-white rounded-[24px] lg:rounded-[28px] overflow-hidden shadow-[0_40px_90px_-20px_rgba(15,35,120,0.45)] flex flex-col lg:flex-row max-h-[95vh]">
          
          {success && (
            <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-[#0a1330]/75 backdrop-blur-xl">
              <div className="bg-white p-9 rounded-3xl max-w-sm w-full text-center shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-5 shadow-lg shadow-blue-600/30">
                  <Check size={28} strokeWidth={3} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Account Created!</h3>
                <p className="text-slate-500 text-sm">Taking you to your dashboard...</p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 lg:top-5 lg:right-5 z-30 w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all active:scale-90"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          {/* BRAND SIDE — Left Side on Signup */}
          <div className="hidden lg:flex lg:w-[55%] relative bg-gradient-to-br from-[#2b52ff] to-[#15298f] p-12 xl:p-16 overflow-hidden flex-col justify-center">
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10 pointer-events-none" />
            <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-white/5 pointer-events-none" />
            <div className="relative z-10 flex flex-col justify-center w-full">
              <h2 className="text-[30px] xl:text-[36px] font-bold text-white leading-[1.2] mb-3 tracking-tight max-w-lg">
                Join the ultimate SMM growth ecosystem.
              </h2>
              <p className="text-blue-100/80 text-sm mb-8 max-w-md">
                Create your account to automate campaigns, scale follower growth, and track orders instantly.
              </p>

              <div className="relative w-full max-w-xl">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl text-white">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[12px] font-semibold text-blue-200 uppercase tracking-wide">Ecosystem Perks</span>
                    <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Instant Access
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-white/10 rounded-xl p-3 text-center">
                      <Users size={16} className="text-blue-200 mx-auto mb-1" />
                      <span className="text-[11px] text-blue-100 block">Active Users</span>
                      <p className="text-sm font-bold">45K+</p>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3 text-center">
                      <TrendingUp size={16} className="text-blue-200 mx-auto mb-1" />
                      <span className="text-[11px] text-blue-100 block">Success Rate</span>
                      <p className="text-sm font-bold">99.9%</p>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3 text-center">
                      <Clock size={16} className="text-blue-200 mx-auto mb-1" />
                      <span className="text-[11px] text-blue-100 block">Support</span>
                      <p className="text-sm font-bold">24/7</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {[
                      { icon: Instagram, text: 'Automated Instagram engagement' },
                      { icon: Music2, text: 'High-retention TikTok views & shares' },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-xs text-blue-100 bg-white/5 p-2.5 rounded-xl">
                        <row.icon size={15} className="text-blue-300 shrink-0" />
                        <span>{row.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Floating mini badge */}
                <div className="absolute -right-4 -bottom-6 bg-white rounded-2xl p-3.5 shadow-xl w-40 text-slate-900">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Setup Time</p>
                  <p className="text-lg font-bold text-blue-600">Under 30s</p>
                </div>
              </div>
            </div>
          </div>

          {/* FORM SIDE — Right Side on Signup (Explicitly padded with pt-12 to push content down below close button) */}
          <div className="w-full lg:w-[45%] flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-y-auto lg:overflow-visible max-h-[90vh] lg:max-h-none [scrollbar-width:thin] [scrollbar-color:transparent_transparent] hover:[scrollbar-color:rgba(150,150,150,0.4)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full">
            <div className="w-full max-w-[380px] mx-auto pt-12 sm:pt-14 pb-4">
              
              {/* Logo with clear spacing */}
              <div className="flex items-center gap-2 mb-4 lg:mb-5">
                {!logoFailed ? (
                  <img
                    src={LOGO_URL}
                    alt="DzD Marketing"
                    className="h-7 lg:h-8 w-auto"
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <span className="text-base lg:text-lg font-bold text-slate-900 tracking-tight">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                )}
              </div>

              <h1 className="text-[20px] sm:text-[24px] font-bold text-slate-900 tracking-tight mb-1">
                Create Account
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mb-3.5 lg:mb-4">
                Join the elite marketing ecosystem today.
              </p>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] sm:text-[12px] font-semibold text-slate-700 mb-1">Full Name</label>
                    <div className="flex items-center gap-2 h-[40px] sm:h-[42px] px-3 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all bg-white">
                      <User size={15} className="text-slate-400 shrink-0" />
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full h-full bg-transparent outline-none text-[12px] sm:text-[13px] text-slate-900 placeholder:text-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] sm:text-[12px] font-semibold text-slate-700 mb-1">Username</label>
                    <div className="flex items-center gap-1.5 h-[40px] sm:h-[42px] px-3 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all bg-white">
                      <span className="font-bold text-slate-400 text-xs">@</span>
                      <input
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="username"
                        className="w-full h-full bg-transparent outline-none text-[12px] sm:text-[13px] text-slate-900 placeholder:text-slate-400"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] sm:text-[12px] font-semibold text-slate-700 mb-1">Email Address</label>
                  <div className="flex items-center gap-2 h-[40px] sm:h-[42px] px-3.5 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all bg-white">
                    <Mail size={16} className="text-slate-400 shrink-0" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full h-full bg-transparent outline-none text-[12px] sm:text-[13px] text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Password field stacked */}
                <div>
                  <label className="block text-[11px] sm:text-[12px] font-semibold text-slate-700 mb-1">Password</label>
                  <div className="flex items-center gap-2 h-[40px] sm:h-[42px] px-3 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all bg-white">
                    <Lock size={15} className="text-slate-400 shrink-0" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-full bg-transparent outline-none text-[12px] sm:text-[13px] text-slate-900 placeholder:text-slate-400"
                    />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-slate-400 hover:text-slate-600 shrink-0 p-1">
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password field stacked */}
                <div>
                  <label className="block text-[11px] sm:text-[12px] font-semibold text-slate-700 mb-1">Confirm Password</label>
                  <div className={`flex items-center gap-2 h-[40px] sm:h-[42px] px-3 rounded-xl border focus-within:border-blue-500 transition-all bg-white ${confirmPassword && password !== confirmPassword ? 'border-red-400 bg-red-50/50' : 'border-slate-200'}`}>
                    <Lock size={15} className="text-slate-400 shrink-0" />
                    <input
                      required
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-full bg-transparent outline-none text-[12px] sm:text-[13px] text-slate-900 placeholder:text-slate-400"
                    />
                    <button type="button" onClick={() => setShowConfirmPassword((v) => !v)} className="text-slate-400 hover:text-slate-600 shrink-0 p-1">
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {/* Cloudflare Turnstile mount point */}
                <div className={`w-full flex justify-center py-1 overflow-hidden rounded-xl bg-slate-50 border border-slate-200/80 transition-all ${captchaError ? 'ring-2 ring-red-400 border-red-300' : ''}`}>
                  <div className="transform scale-[0.82] sm:scale-95 origin-center">
                    <Turnstile
                      ref={turnstileRef}
                      sitekey={siteKey}
                      onVerify={onCaptchaVerify}
                      onExpire={onCaptchaExpire}
                      onError={handleCaptchaError}
                      theme="light"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAgreed((v) => !v)}
                  className="flex items-center gap-2 text-left pt-0.5 cursor-pointer select-none"
                >
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${agreed ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'}`}>
                    {agreed && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="text-[11px] sm:text-[12px] text-slate-600">
                    Accept <span className="font-semibold text-blue-600">Terms of Service</span>
                  </span>
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[44px] sm:h-[46px] bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-blue-600/25 mt-1 text-[13px] sm:text-[14px]"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : <>Create Account <ArrowRight size={16} /></>}
                </button>
              </form>

              <div className="relative my-3 sm:my-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
                  <span className="bg-white px-3 text-slate-400">or</span>
                </div>
              </div>

              {/* Google Signup */}
              <button
                type="button"
                onClick={handleGoogleSignup}
                disabled={googleLoading}
                className="w-full h-[42px] sm:h-[46px] border border-slate-200 rounded-xl flex items-center justify-center gap-3 font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-sm text-[12px] sm:text-[13px]"
              >
                {googleLoading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <>
                    <svg width={16} height={16} viewBox="0 0 24 24" className="sm:w-[18px] sm:h-[18px]">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    Sign up with Google
                  </>
                )}
              </button>

              <p className="mt-3.5 sm:mt-4 text-center text-[12px] sm:text-[13px] text-slate-500">
                Already have an account?{' '}
                <button type="button" onClick={onSwitchToLogin} className="font-semibold text-blue-600 hover:text-blue-700">
                  Login
                </button>
              </p>

            </div>
          </div>

        </div>
      </div>
    </>
  );
}
