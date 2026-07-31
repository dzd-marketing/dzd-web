import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock, Mail, Eye, EyeOff, X, Check, Loader2, Zap, Shield,
} from 'lucide-react';
import Turnstile from 'react-turnstile';
import { api } from './src/services/api';

declare global {
  interface Window {
    google?: any;
  }
}

type Props = {
  onLogin: (user: any) => void;
  onClose: () => void;
  onSwitchToSignup: () => void;
};

export default function LoginPage({ onLogin, onClose, onSwitchToSignup }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [captchaError, setCaptchaError] = useState(false);

  const navigate = useNavigate();
  const turnstileRef = useRef<any>(null);
  const captchaResolve = useRef<((token: string) => void) | null>(null);
  const captchaReject = useRef<((reason?: unknown) => void) | null>(null);

  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => script.remove();
  }, []);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleAuthSuccess = (user: any) => {
    setSuccess(true);
    setError('');
    onLogin(user);
    setTimeout(() => {
      onClose();
      navigate('/dashboard');
    }, 1500);
  };

  // Turnstile runs only when the normal Login button is submitted.
  // It is invisible in the UI; Google sign-in does not wait for CAPTCHA.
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
    } catch {
      return false;
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      // The security check starts automatically in the background here.
      const captchaToken = await getCaptchaToken();
      const captchaValid = await verifyCaptcha(captchaToken);
      if (!captchaValid) throw new Error('Security check failed. Please try again.');

      const response = await api.login({ email, password });
      if (!response.success) {
        throw new Error(response.message || 'Invalid email or password.');
      }

      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      handleAuthSuccess(response.user);
    } catch (err: any) {
      setError(err.message || 'Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      if (!window.google?.accounts?.oauth2) {
        setError('Google sign-in is loading. Please try again in a moment.');
        setLoading(false);
        return;
      }

      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response: any) => {
          if (!response.code) {
            setError('Google sign-in was cancelled.');
            setLoading(false);
            return;
          }
          try {
            const result = await api.googleAuth({
              code: response.code,
              redirect_uri: 'postmessage',
            });
            if (!result.success) throw new Error(result.message || 'Google sign-in failed.');
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            handleAuthSuccess(result.user);
          } catch (err: any) {
            setError(err.message || 'Google sign-in failed.');
            setLoading(false);
          }
        },
        error_callback: () => {
          setError('Google sign-in failed. Please try again.');
          setLoading(false);
        },
      });
      client.requestCode();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-0 backdrop-blur-md sm:p-5">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative my-0 flex min-h-screen w-full max-w-5xl overflow-hidden border border-slate-200/70 bg-white shadow-2xl shadow-blue-950/20 dark:my-5 dark:border-white/10 dark:bg-[#212222] sm:min-h-0 sm:rounded-[2rem]">
        {success && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-6 backdrop-blur-xl">
            <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-white/15 p-10 text-center shadow-2xl">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/40">
                <Check size={32} strokeWidth={3} />
              </div>
              <h2 className="mb-2 text-2xl font-black text-white">Access Granted</h2>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-100/70">Login successful.<br />Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        <button onClick={onClose} className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/70 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/15" aria-label="Close">
          <X size={20} />
        </button>

        <aside className="relative hidden w-5/12 overflow-hidden bg-gradient-to-br from-blue-950 via-slate-950 to-slate-900 p-14 lg:flex lg:flex-col lg:justify-center">
          <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-blue-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative z-10">
            <div className="mb-14 flex items-center gap-3 text-2xl font-black uppercase tracking-tight text-white">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-xl shadow-blue-600/40"><Zap size={26} fill="white" /></div>
              DzD <span className="text-blue-400">Cloud</span>
            </div>
            <h1 className="mb-10 text-5xl font-black leading-[1.05] tracking-tight text-white">Secure<br />Access<br /><span className="text-blue-400">Authorized.</span></h1>
            <div className="space-y-5 text-[10px] font-black uppercase tracking-[.2em] text-slate-400">
              {['Cloud Distribution', 'Real-time Analytics', 'Encrypted Payments'].map((item) => (
                <div className="flex items-center gap-3" key={item}><span className="flex h-6 w-6 items-center justify-center rounded-lg border border-blue-400/20 bg-blue-400/10 text-blue-400"><Check size={14} /></span>{item}</div>
              ))}
            </div>
          </div>
        </aside>

        <main className="relative flex w-full items-center justify-center bg-slate-50 p-6 dark:bg-[#212222] sm:p-10 lg:w-7/12 lg:p-16">
          <div className="pointer-events-none absolute left-1/2 top-1/4 h-64 w-64 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/10" />
          <div className="relative z-10 w-full max-w-md">
            <div className="mb-8 flex items-center justify-center gap-2 lg:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white"><Zap size={20} fill="white" /></div><b className="text-xl text-slate-900 dark:text-white">DzD <span className="text-blue-600">Cloud</span></b></div>
            <div className="mb-9 text-center lg:text-left"><h2 className="mb-2 text-4xl font-black tracking-tight text-slate-900 dark:text-white">Welcome Back</h2><p className="text-[10px] font-bold uppercase tracking-[.2em] text-slate-500">Login with valid credentials</p></div>

            {error && <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-bold text-red-500">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Email
                <div className="relative mt-2"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="mail@example.com" className="h-14 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-white/10 dark:bg-[#292a2a] dark:text-white" /></div>
              </label>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Password
                <div className="relative mt-2"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} /><input required type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-14 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-12 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-white/10 dark:bg-[#292a2a] dark:text-white" /><button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-500" aria-label="Toggle password">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
              </label>

              {/* Invisible Turnstile: it executes automatically only when Login is pressed. */}
              <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
                <Turnstile ref={turnstileRef} sitekey={siteKey} execution="execute" appearance="execute" onVerify={(token) => captchaResolve.current?.(token)} onExpire={() => captchaReject.current?.(new Error('Security check expired.'))} onError={() => { setCaptchaError(true); captchaReject.current?.(new Error('Security check failed.')); }} />
              </div>

              <button type="submit" disabled={loading} className="mt-2 flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-blue-600 text-sm font-black uppercase tracking-[.18em] text-white shadow-xl shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-70">{loading ? <Loader2 className="animate-spin" size={20} /> : <><Shield size={18} /> Login</>}</button>
            </form>

            <div className="relative my-7 flex items-center"><div className="w-full border-t border-slate-200 dark:border-white/10" /><span className="absolute left-1/2 -translate-x-1/2 bg-slate-50 px-4 text-[10px] font-black uppercase tracking-[.2em] text-slate-400 dark:bg-[#212222]">or</span></div>
            <button type="button" onClick={handleGoogleLogin} disabled={loading} className="flex h-14 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-70 dark:border-white/10 dark:bg-[#292a2a] dark:text-white dark:hover:bg-[#303232]"><span className="text-xl font-black text-blue-500">G</span> Sign in with Google</button>
            <p className="mt-8 text-center text-xs text-slate-500">Don't have an account? <button type="button" onClick={onSwitchToSignup} className="font-black text-blue-600 hover:underline">CREATE AN ACCOUNT</button></p>
          </div>
        </main>
      </div>
    </div>
  );
}
