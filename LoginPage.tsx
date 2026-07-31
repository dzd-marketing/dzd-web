import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, AtSign, Eye, EyeOff, X, Check, Loader2, Zap, Shield } from 'lucide-react';
import { api } from './src/services/api';
import Turnstile from 'react-turnstile';

export default function LoginPage({ onLogin, onClose, onSwitchToSignup }: { 
  onLogin: (u: any) => void; 
  onClose: () => void; 
  onSwitchToSignup: () => void; 
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  const turnstileRef = useRef<any>(null);
  const navigate = useNavigate();

  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleAuthSuccess = (userData: any) => {
    setSuccess(true);
    setError('');
    onLogin(userData);
    setTimeout(() => {
      onClose();
      navigate('/dashboard');
    }, 1500);
  };

  // Turnstile dynamic verification helper
  const getCaptchaToken = async (): Promise<string | null> => {
    if (captchaToken) return captchaToken;
    return new Promise((resolve) => {
      if (turnstileRef.current) {
        try {
          turnstileRef.current.execute();
        } catch {
          // If already rendering or executed
        }
      }
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        if (captchaToken) {
          clearInterval(interval);
          resolve(captchaToken);
        } else if (attempts > 30) { // 3 second timeout fallback
          clearInterval(interval);
          resolve(null);
        }
      }, 100);
    });
  };

  const verifyCaptcha = async (token: string) => {
    try {
      const response = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      return data.success;
    } catch (err) {
      console.error('Captcha verification failed:', err);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = await getCaptchaToken();
      if (!token) {
        setError('Security check failed. Please refresh and try again.');
        setLoading(false);
        return;
      }

      const isValidCaptcha = await verifyCaptcha(token);
      if (!isValidCaptcha) {
        setError('Security verification failed. Please try again.');
        setCaptchaToken(null);
        if (turnstileRef.current) turnstileRef.current.reset();
        setLoading(false);
        return;
      }

      const response = await api.login({ email, password });
      if (response.success) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        handleAuthSuccess(response.user);
      } else {
        setError(response.message || 'Invalid email address or password.');
        setLoading(false);
      }
    } catch (err: any) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getCaptchaToken();
      if (!token) {
        setError('Security check failed. Please refresh and try again.');
        setLoading(false);
        return;
      }

      const isValidCaptcha = await verifyCaptcha(token);
      if (!isValidCaptcha) {
        setError('Security verification failed. Please try again.');
        setCaptchaToken(null);
        if (turnstileRef.current) turnstileRef.current.reset();
        setLoading(false);
        return;
      }

      if (typeof google === 'undefined' || !google.accounts) {
        setError('Google sign-in service is loading. Please try again.');
        setLoading(false);
        return;
      }

      const client = google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response) => {
          if (response.code) {
            try {
              const result = await api.googleAuth({
                code: response.code,
                redirect_uri: 'postmessage'
              });
              if (result.success) {
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));
                handleAuthSuccess(result.user);
              } else {
                setError(result.message || 'Google sign-in failed.');
                setLoading(false);
              }
            } catch (exchangeError) {
              console.error('Token exchange failed:', exchangeError);
              setError('Google sign-in failed.');
              setLoading(false);
            }
          }
        },
        error_callback: (err) => {
          console.error('Google OAuth error:', err);
          setError('Google sign-in was canceled or failed.');
          setLoading(false);
        }
      });
      client.requestCode();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed');
      setLoading(false);
      setCaptchaToken(null);
    }
  };

  const handleRestoreClick = () => {
    onClose();
    navigate('/forgot');
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-0 sm:p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md transition-all">
      {/* Background Backdrop Overlay */}
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} />

      {/* Main Container */}
      <div className="relative w-full h-full sm:h-auto sm:max-w-5xl bg-white dark:bg-[#212222] sm:rounded-3xl overflow-y-auto sm:overflow-hidden shadow-2xl transition-all border border-slate-200 dark:border-white/10">

        {/* Subtle Ambient Glow Effects for Dark Mode */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none hidden dark:block">
          <div className="absolute -top-32 -right-32 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"></div>
        </div>

        {/* Success Overlay */}
        {success && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-white/80 dark:bg-[#212222]/90 backdrop-blur-xl animate-fade-in">
            <div className="bg-white dark:bg-[#1a1b1b] border border-slate-200 dark:border-white/10 p-8 rounded-3xl max-w-sm w-full text-center shadow-xl">
              <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-blue-600/30">
                <Check size={28} strokeWidth={3} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Access Granted</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 w-9 h-9 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition-all active:scale-95"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col lg:flex-row h-full sm:h-auto relative z-10">
          
          {/* ─── LEFT SIDE - Form Controls ────────────────────────────────── */}
          <div className="w-full lg:w-7/12 bg-white dark:bg-[#212222] flex items-center justify-center p-6 sm:p-10 lg:p-14 min-h-screen sm:min-h-0">
            <div className="w-full max-w-md mx-auto">
              
              {/* Header */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-600/30">
                    <Zap size={20} fill="white" />
                  </div>
                  <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                    DZD-<span className="text-blue-600 dark:text-blue-500">Cloud</span>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Welcome Back!
                </h1>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-normal">
                  Sign in to access your dashboard and continue optimizing your workspace.
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full h-11 bg-slate-50 dark:bg-[#1a1b1b] border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-4 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all text-sm"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                {/* Password input */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full h-11 bg-slate-50 dark:bg-[#1a1b1b] border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all text-sm"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Checkbox and Forgot Password */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#1a1b1b] text-blue-600 focus:ring-blue-500 focus:ring-offset-0" 
                    />
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleRestoreClick}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-500 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Hidden Background Turnstile CAPTCHA */}
                <div className="hidden">
                  <Turnstile
                    ref={turnstileRef}
                    sitekey={siteKey}
                    onVerify={(token) => setCaptchaToken(token)}
                    onExpire={() => setCaptchaToken(null)}
                    onError={() => setCaptchaToken(null)}
                    execution="execute"
                    size="invisible"
                  />
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-11 rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed text-sm mt-2"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <>
                      <Shield size={16} />
                      Sign In
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-white/10"></div>
                </div>
                <div className="relative flex justify-center text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span className="bg-white dark:bg-[#212222] px-3">OR</span>
                </div>
              </div>

              {/* Social Login Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full bg-slate-50 dark:bg-[#1a1b1b] border border-slate-200 dark:border-white/10 h-11 rounded-xl flex items-center justify-center gap-3 font-semibold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-[#282929] transition-all text-xs active:scale-[0.99]"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>

              {/* Sign Up Link */}
              <p className="mt-6 text-center text-slate-500 dark:text-slate-400 font-medium text-xs">
                Don't have an account?{' '}
                <button
                  onClick={onSwitchToSignup}
                  className="text-blue-600 dark:text-blue-500 font-bold hover:underline"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </div>

          {/* ─── RIGHT SIDE - Modern Branding / Testimonial Section ────────── */}
          <div className="hidden lg:flex lg:w-5/12 bg-slate-900 dark:bg-[#181919] text-white flex-col justify-between p-12 xl:p-14 relative overflow-hidden border-l border-slate-200 dark:border-white/5">
            {/* Background Glows */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 my-auto">
              <h2 className="text-3xl xl:text-4xl font-bold leading-tight mb-6">
                Empower Your Workflow with Smarter Automation
              </h2>
              
              <blockquote className="border-l-2 border-blue-500 pl-4 py-1 text-slate-300 text-sm italic mb-6">
                "DZD-Cloud has completely transformed our operations. It's reliable, efficient, and ensures our scale remains top-notch."
              </blockquote>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center font-bold text-blue-400 text-sm">
                  MC
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Michael Carter</h4>
                  <p className="text-[11px] text-slate-400">Software Engineer at DevCore</p>
                </div>
              </div>
            </div>

            {/* Footer Features */}
            <div className="relative z-10 pt-8 border-t border-slate-800 dark:border-white/10">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-3">Integrates Seamlessly</p>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-400">
                <span>Cloud Auth</span>
                <span>•</span>
                <span>Real-time Analytics</span>
                <span>•</span>
                <span>Encrypted Data</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
