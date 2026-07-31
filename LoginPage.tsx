import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, X, Check, Loader2, TrendingUp, Users, Clock, Instagram, Music2, Youtube } from 'lucide-react';
import { api } from './src/services/api';
import Turnstile from 'react-turnstile';

// Swap for your real hosted logo path, e.g. '/assets/logo.png'
const LOGO_URL = '/assets/dzd-logo.png';

export default function LoginPage({ onLogin, onClose, onSwitchToSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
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
    return () => document.body.removeChild(script);
  }, []);

  useEffect(() => {
    const handleEsc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleAuthSuccess = (userData) => {
    setSuccess(true);
    setError('');
    onLogin(userData);
    setTimeout(() => {
      onClose();
      navigate('/dashboard');
    }, 1400);
  };

  const verifyCaptcha = async (token) => {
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

  // Email + password login still requires Turnstile — this is the
  // credential-stuffing / brute-force surface, so it stays gated.
  const handleSubmit = async (e) => {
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
        setLoading(false);
        return;
      }
      const response = await api.login({ email, password });
      if (response.success) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        handleAuthSuccess(response.user);
      } else {
        setError(response.message || 'Invalid email or password. Please check and try again.');
        setLoading(false);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  // Google sign-in is intentionally NOT gated behind the Turnstile check.
  // Google's own OAuth consent flow already carries its own bot/abuse
  // protection, so the button stays clickable the whole time, including
  // while a Turnstile challenge is still mid-verify.
  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      if (typeof google === 'undefined' || !google.accounts) {
        setError('Google sign-in is loading. Please try again in a moment.');
        setGoogleLoading(false);
        return;
      }
      const client = google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response) => {
          if (response.code) {
            try {
              const result = await api.googleAuth({ code: response.code, redirect_uri: 'postmessage' });
              if (result.success) {
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));
                handleAuthSuccess(result.user);
              } else {
                setError(result.message || 'Google sign-in failed. Please try again.');
                setGoogleLoading(false);
              }
            } catch (exchangeError) {
              console.error('Token exchange failed:', exchangeError);
              setError('Google sign-in failed. Please try again.');
              setGoogleLoading(false);
            }
          } else {
            setGoogleLoading(false);
          }
        },
        error_callback: (err) => {
          console.error('Google OAuth error:', err);
          setError('Google sign-in failed. Please try again.');
          setGoogleLoading(false);
        }
      });
      client.requestCode();
    } catch (err) {
      setError(err.message || 'Google sign-in failed');
      setGoogleLoading(false);
    }
  };

  const handleRestoreClick = () => {
    onClose();
    navigate('/forgot');
  };

  const onCaptchaVerify = (token) => {
    setCaptchaToken(token);
    setCaptchaError(false);
    setError('');
  };
  const onCaptchaExpire = () => setCaptchaToken(null);
  const onCaptchaError = () => {
    setCaptchaError(true);
    setError('Security check failed. Please try again.');
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-[#050a1a]/80 backdrop-blur-md overflow-hidden">
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} />

      <div className="relative w-full max-w-[400px] lg:max-w-5xl max-h-[92vh] bg-white rounded-[28px] overflow-y-auto shadow-[0_40px_90px_-20px_rgba(15,35,120,0.45)]">

        {success && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-[#0a1330]/70 backdrop-blur-xl">
            <div className="bg-white p-9 rounded-3xl max-w-sm w-full text-center shadow-2xl">
              <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-5 shadow-lg shadow-blue-600/30">
                <Check size={28} strokeWidth={3} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Signed in</h2>
              <p className="text-slate-500 text-sm">Taking you to your dashboard...</p>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20 w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all active:scale-90"
        >
          <X size={18} />
        </button>

        {/* ============ MOBILE LAYOUT ============ */}
        <div className="lg:hidden p-6 sm:p-8">
          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-[13px] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            <div>
              <label className="block text-[14px] font-semibold text-slate-900 mb-1">Email</label>
              <div className="flex items-center gap-2.5 h-[50px] px-3.5 rounded-[10px] border border-slate-200 focus-within:border-blue-600 transition-colors">
                <Mail size={18} className="text-slate-400 shrink-0" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full h-full bg-transparent outline-none text-[14px] text-slate-900 placeholder:text-slate-400"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-slate-900 mb-1 mt-1">Password</label>
              <div className="flex items-center gap-2.5 h-[50px] px-3.5 rounded-[10px] border border-slate-200 focus-within:border-blue-600 transition-colors">
                <Lock size={18} className="text-slate-400 shrink-0" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full h-full bg-transparent outline-none text-[14px] text-slate-900 placeholder:text-slate-400"
                  placeholder="Enter your password"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600 shrink-0">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-[13px] text-slate-600 cursor-pointer select-none">
                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Remember me
              </label>
              <button type="button" onClick={handleRestoreClick} className="text-[13px] font-semibold text-blue-600">
                Forgot password?
              </button>
            </div>

            {/* Cloudflare Turnstile mount point — same live widget as desktop */}
            <div className={`rounded-[10px] overflow-hidden mt-1 ${captchaError ? 'ring-2 ring-red-400' : ''}`}>
              <Turnstile
                sitekey={siteKey}
                onVerify={onCaptchaVerify}
                onExpire={onCaptchaExpire}
                onError={onCaptchaError}
                theme="light"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[15px] rounded-[10px] flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-[14px] text-slate-500 mt-3">
            Don't have an account?{' '}
            <button onClick={onSwitchToSignup} className="font-semibold text-blue-600">
              Sign up
            </button>
          </p>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
            <div className="relative flex justify-center text-[13px]">
              <span className="bg-white px-3 text-slate-400">Or with</span>
            </div>
          </div>

          {/* Google only — Apple removed. Not gated behind Turnstile, see handleGoogleLogin */}
          <button
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="w-full h-[50px] border border-slate-200 rounded-[10px] flex items-center justify-center gap-3 font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {googleLoading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <>
                <svg width={18} height={18} viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign in with Google
              </>
            )}
          </button>
        </div>

        {/* ============ DESKTOP LAYOUT ============ */}
        <div className="hidden lg:flex">
          {/* Form side */}
          <div className="flex lg:w-[40%] items-center justify-center p-6 sm:p-10 lg:p-12">
            <div className="w-full max-w-sm mx-auto">

              {/* Logo — image with automatic text fallback if it fails to load, desktop only */}
              <div className="hidden lg:flex items-center gap-2 mb-8">
                {!logoFailed ? (
                  <img
                    src={LOGO_URL}
                    alt="DzD Marketing"
                    className="h-9 w-auto"
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <span className="text-lg font-bold text-slate-900 tracking-tight">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                )}
              </div>

              <h1 className="text-[26px] sm:text-[30px] font-bold text-slate-900 tracking-tight mb-1.5">
                Welcome back
              </h1>
              <p className="text-sm text-slate-500 mb-7">
                Enter your email and password to access your panel.
              </p>

              {error && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-[13px] font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">Email</label>
                  <div className="flex items-center gap-2.5 h-[50px] px-4 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all">
                    <Mail size={18} className="text-slate-400 shrink-0" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full h-full bg-transparent outline-none text-[14px] text-slate-900 placeholder:text-slate-400"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">Password</label>
                  <div className="flex items-center gap-2.5 h-[50px] px-4 rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-[1.5px] focus-within:ring-blue-500/30 transition-all">
                    <Lock size={18} className="text-slate-400 shrink-0" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full h-full bg-transparent outline-none text-[14px] text-slate-900 placeholder:text-slate-400"
                      placeholder="••••••••"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600 shrink-0">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-[13px] text-slate-600 cursor-pointer select-none">
                    <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                    Remember me
                  </label>
                  <button type="button" onClick={handleRestoreClick} className="text-[13px] font-semibold text-blue-600 hover:text-blue-700">
                    Forgot password?
                  </button>
                </div>

                {/* Cloudflare Turnstile mount point — this IS the actual widget.
                    It renders whatever Cloudflare's script injects (checkbox, spinner,
                    the "Success!" state, and the required Privacy/Terms footer).
                    Nothing to fake here — as long as siteKey is set and the script
                    loads, the real box shows up in this exact spot. */}
                <div className={`rounded-xl overflow-hidden ${captchaError ? 'ring-2 ring-red-400' : ''}`}>
                  <Turnstile
                    ref={turnstileRef}
                    sitekey={siteKey}
                    onVerify={onCaptchaVerify}
                    onExpire={onCaptchaExpire}
                    onError={onCaptchaError}
                    theme="light"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[50px] bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Log in'}
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
                  <span className="bg-white px-3 text-slate-400">or</span>
                </div>
              </div>

              {/* Always enabled — not gated behind Turnstile, see handleGoogleLogin */}
              <button
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full h-[50px] border border-slate-200 rounded-xl flex items-center justify-center gap-3 font-semibold text-slate-700 hover:bg-slate-50 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {googleLoading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <>
                    <svg width={18} height={18} viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    Sign in with Google
                  </>
                )}
              </button>

              <p className="mt-7 text-center text-[13px] text-slate-500">
                Don't have an account?{' '}
                <button onClick={onSwitchToSignup} className="font-semibold text-blue-600 hover:text-blue-700">
                  Sign up
                </button>
              </p>
            </div>
          </div>

          {/* Brand side — desktop only, wider with a fuller panel mockup */}
          <div className="hidden lg:flex lg:w-[60%] relative bg-gradient-to-br from-[#2b52ff] to-[#15298f] p-12 xl:p-16 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10" />
            <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-white/5" />

            <div className="relative z-10 flex flex-col justify-center w-full">
              <h2 className="text-[30px] xl:text-[36px] font-bold text-white leading-[1.2] mb-3 tracking-tight max-w-lg">
                Grow your reach. Run every campaign from one panel.
              </h2>
              <p className="text-blue-100/80 text-sm mb-9 max-w-md">
                Log in to track orders, followers, and engagement across every service in real time.
              </p>

              <div className="relative w-full max-w-xl">
                <div className="bg-white rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[12px] font-semibold text-slate-400 uppercase tracking-wide">Panel overview</span>
                    <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">Live</span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-slate-50 rounded-xl p-3.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
                        <TrendingUp size={13} />
                        <span className="text-[11px] font-medium">Orders today</span>
                      </div>
                      <p className="text-lg font-bold text-slate-900">1,284</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
                        <Users size={13} />
                        <span className="text-[11px] font-medium">Followers sent</span>
                      </div>
                      <p className="text-lg font-bold text-slate-900">86.2K</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3.5">
                      <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
                        <Clock size={13} />
                        <span className="text-[11px] font-medium">Avg delivery</span>
                      </div>
                      <p className="text-lg font-bold text-slate-900">00:04:12</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2.5">
                      {[
                        { name: 'Instagram followers', pct: 92 },
                        { name: 'TikTok views', pct: 68 },
                        { name: 'YouTube watch time', pct: 41 },
                      ].map((row) => (
                        <div key={row.name}>
                          <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                            <span>{row.name}</span>
                            <span className="font-semibold text-slate-700">{row.pct}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${row.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3.5 space-y-2.5">
                      {[
                        { icon: Instagram, name: 'Instagram', status: 'Completed', color: 'text-blue-600' },
                        { icon: Music2, name: 'TikTok', status: 'In queue', color: 'text-amber-600' },
                        { icon: Youtube, name: 'YouTube', status: 'Completed', color: 'text-blue-600' },
                      ].map((row) => (
                        <div key={row.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <row.icon size={14} className="text-slate-400" />
                            <span className="text-[12px] text-slate-700">{row.name}</span>
                          </div>
                          <span className={`text-[11px] font-semibold ${row.color}`}>{row.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Floating overlay card, like the reference design */}
                <div className="absolute -right-6 -bottom-8 bg-white rounded-2xl p-4 shadow-xl w-44">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Total sales</p>
                  <p className="text-xl font-bold text-slate-900 mb-2">$18,940</p>
                  <div className="flex items-end gap-1 h-8">
                    {[40, 65, 50, 80, 60, 90, 70].map((h, i) => (
                      <div key={i} className="flex-1 bg-blue-600 rounded-sm" style={{ height: `${h}%`, opacity: 0.5 + i * 0.07 }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
