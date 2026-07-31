import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, X, Check, Loader2, Zap, Shield } from 'lucide-react';
import { api } from './src/services/api';
import Turnstile from 'react-turnstile';

export default function LoginPage({ onLogin, onClose, onSwitchToSignup }: { 
  onLogin: (u: any) => void, 
  onClose: () => void, 
  onSwitchToSignup: () => void 
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState(false);
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const turnstileRef = useRef(null);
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

  const verifyCaptcha = async (token: string) => {
    try {
      const response = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Captcha verification failed:', error);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaToken) {
      setError('Please complete the security check');
      setCaptchaError(true);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const isValidCaptcha = await verifyCaptcha(captchaToken);
      if (!isValidCaptcha) {
        setError('Security check failed. Please try again.');
        setCaptchaToken(null);
        setIsCaptchaVerified(false);
        setLoading(false);
        return;
      }
      const response = await api.login({ email, password });
      if (response.success) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        handleAuthSuccess(response.user);
      } else {
        setError(response.message || 'Invalid email address or password. Please check and try again!');
        setLoading(false);
      }
    } catch (err: any) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!captchaToken) {
      setError('Please complete the security check first');
      setCaptchaError(true);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const isValidCaptcha = await verifyCaptcha(captchaToken);
      if (!isValidCaptcha) {
        setError('Security check failed. Please try again.');
        setCaptchaToken(null);
        setIsCaptchaVerified(false);
        setLoading(false);
        return;
      }
      if (typeof google === 'undefined' || !google.accounts) {
        setError('Google sign-in is loading. Please try again in a moment.');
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
                setError(result.message || 'Google sign-in failed. Please try again.');
                setLoading(false);
              }
            } catch (exchangeError) {
              console.error('Token exchange failed:', exchangeError);
              setError('Google sign-in failed. Please try again.');
              setLoading(false);
            }
          }
        },
        error_callback: (error) => {
          console.error('Google OAuth error:', error);
          setError('Google sign-in failed. Please try again.');
          setLoading(false);
        }
      });
      client.requestCode();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed');
      setLoading(false);
      setCaptchaToken(null);
      setIsCaptchaVerified(false);
    }
  };

  const handleRestoreClick = () => {
    onClose();
    navigate('/forgot');
  };

  const onCaptchaVerify = (token: string) => {
    setCaptchaToken(token);
    setCaptchaError(false);
    setError('');
    setIsCaptchaVerified(true);
  };

  const onCaptchaExpire = () => {
    setCaptchaToken(null);
    setIsCaptchaVerified(false);
  };

  const onCaptchaError = () => {
    setCaptchaError(true);
    setError('Security check failed. Please try again.');
    setIsCaptchaVerified(false);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-hidden">
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} />
      
      <div className="relative w-full h-full sm:h-auto sm:max-w-5xl bg-black sm:rounded-[2.5rem] overflow-y-auto sm:overflow-hidden shadow-[0_48px_100px_-12px_rgba(0,0,0,1)] animate-scale-in border border-white/5">
        
        {/* Glow Effect Background - Blue Glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/30 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-400/10 rounded-full blur-3xl"></div>
        </div>

        {/* Premium Success Overlay */}
        {success && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-2xl animate-fade-in">
            <div className="bg-white/10 border border-white/20 backdrop-blur-3xl p-10 rounded-[2.5rem] max-w-sm w-full text-center shadow-[0_0_50px_rgba(59,130,246,0.2)] animate-scale-in">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-blue-600/40 transform scale-110">
                <Check size={32} strokeWidth={3} />
              </div>
              <h2 className="text-2xl font-black text-white mb-3 tracking-tighter uppercase">Access Granted</h2>
              <p className="text-blue-200/60 text-xs font-bold tracking-[0.2em] uppercase leading-relaxed">Login successful.<br />Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all active:scale-90"
        >
          <X size={20} />
        </button>

        <div className="flex flex-col lg:flex-row h-full sm:h-auto relative z-10">
          
          {/* ─── LEFT SIDE - Brand / Features ─────────────────────────────── */}
          <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-black via-[#0a0a0a] to-[#111111] border-r border-white/5 flex-col p-12 xl:p-16 relative overflow-hidden">
            <div className="absolute inset-0 opacity-30">
              <div className="absolute top-0 left-0 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl"></div>
            </div>
            
            <div className="relative z-10 flex flex-col h-full justify-center">
              {/* Logo */}
              <div className="flex items-center gap-3 mb-12 xl:mb-16">
                <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-blue-600/30">
                  <Zap size={24} fill="white" />
                </div>
                <span className="text-2xl font-black text-white uppercase tracking-tighter">
                  DzD <span className="text-blue-500">Marketing</span>
                </span>
              </div>
              
              {/* Main Heading */}
              <h1 className="text-4xl xl:text-5xl font-black text-white leading-[1.1] mb-8 tracking-tighter">
                Secure <br />Access<br />
                <span className="text-blue-500">Authorized.</span>
              </h1>

              {/* Features List */}
              <div className="space-y-4">
                {[
                  { label: 'Cloud Distribution' },
                  { label: 'Real-time Analytics' },
                  { label: 'Encrypted Payments' }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs font-bold text-slate-400 uppercase tracking-[0.15em]">
                    <div className="w-5 h-5 rounded-md bg-blue-500/20 flex items-center justify-center text-blue-400 border border-blue-500/20">
                      <Check size={12} strokeWidth={3} />
                    </div>
                    {item.label}
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="mt-16 pt-8 border-t border-white/5">
                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.3em]">Access DzD Auth v4.2</p>
              </div>
            </div>
          </div>

          {/* ─── RIGHT SIDE - Login Form ──────────────────────────────────── */}
          <div className="w-full lg:w-7/12 bg-black flex items-center justify-center p-6 sm:p-8 lg:p-12 xl:p-16 min-h-screen sm:min-h-0">
            <div className="w-full max-w-md mx-auto">
              
              {/* Mobile Header */}
              <div className="lg:hidden flex flex-col items-center justify-center mb-8">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-xl">
                    <Zap size={20} fill="white" />
                  </div>
                  <span className="text-xl font-black text-white uppercase tracking-tighter">
                    DzD <span className="text-blue-500">Marketing</span>
                  </span>
                </div>
              </div>

              {/* Form Header */}
              <div className="mb-8 lg:mb-10 text-center lg:text-left">
                <h2 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tighter">
                  Welcome Back
                </h2>
                <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px] sm:text-[11px]">
                  Continue to dashboard with your valid credentials...
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-widest animate-shake">
                  {error}
                </div>
              )}

              {/* ─── Login Form ───────────────────────────────────────────── */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 ml-1">
                    Email
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-[18px] h-[18px]" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full h-12 bg-[#0a0a0a] border border-white/10 rounded-xl pl-12 pr-4 text-white placeholder:text-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                      placeholder="Enter your Email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="flex justify-between items-center px-1 mb-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={handleRestoreClick}
                      className="text-[10px] font-black text-blue-500 hover:text-blue-400 uppercase tracking-widest transition-colors"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-[18px] h-[18px]" />
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full h-12 bg-[#0a0a0a] border border-white/10 rounded-xl pl-12 pr-12 text-white placeholder:text-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                      placeholder="Enter your Password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-white/10 bg-[#0a0a0a] text-blue-600 focus:ring-blue-500 focus:ring-offset-0" 
                  />
                  <span className="text-xs text-slate-400 font-medium">Remember me</span>
                </div>

                {/* Turnstile CAPTCHA */}
                <div className={`flex justify-center my-3 ${captchaError ? 'ring-2 ring-red-500 rounded-lg' : ''}`}>
                  <Turnstile
                    ref={turnstileRef}
                    sitekey={siteKey}
                    onVerify={onCaptchaVerify}
                    onExpire={onCaptchaExpire}
                    onError={onCaptchaError}
                    theme="dark"
                    className="scale-90 sm:scale-100"
                  />
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-[0.2em] text-xs"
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
                  <div className="w-full border-t border-white/5"></div>
                </div>
                <div className="relative flex justify-center text-[9px] uppercase font-black">
                  <span className="bg-black px-4 text-slate-600 tracking-[0.2em]">Or With</span>
                </div>
              </div>

              {/* ─── Social Login - Google Only ───────────────────────────── */}
              <button
                onClick={handleGoogleLogin}
                disabled={loading || !isCaptchaVerified}
                className={`w-full bg-[#0a0a0a] border border-white/10 h-12 rounded-xl flex items-center justify-center gap-3 font-bold text-white hover:bg-[#111111] transition-all text-xs uppercase tracking-wider ${
                  !isCaptchaVerified ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>

              {/* Sign Up Link */}
              <p className="mt-6 text-center text-slate-500 font-bold text-[10px] uppercase tracking-widest">
                Don't have an account?{' '}
                <button
                  onClick={onSwitchToSignup}
                  className="text-blue-500 font-black hover:text-blue-400 hover:underline underline-offset-4 transition-colors"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
