import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, X, Check, Loader2, TrendingUp, Users, Clock, Instagram, Music2, Youtube } from 'lucide-react';
import { api } from './src/services/api';
import Turnstile from 'react-turnstile';

const LOGO_URL = '/assets/dzd-logo.png';

export default function LoginPage({ onLogin, onClose, onSwitchToSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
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
    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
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

  const handleAppleLogin = async () => {
    setAppleLoading(true);
    setError('');
    // Placeholder or Apple sign-in hook
    setTimeout(() => {
      setError('Apple sign-in is not configured yet.');
      setAppleLoading(false);
    }, 800);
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
  const handleCaptchaError = () => {
    setCaptchaError(true);
    setError('Security check failed. Please try again.');
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-[#050a1a]/85 backdrop-blur-md overflow-hidden">
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} />
      
      {/* Modal container: fixed height/auto on mobile without scrollbars */}
      <div className="relative w-full max-w-[420px] lg:max-w-5xl bg-white rounded-[24px] sm:rounded-[28px] overflow-hidden shadow-[0_40px_90px_-20px_rgba(15,35,120,0.45)] flex flex-col max-h-[95vh]">
        {success && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-[#0a1330]/75 backdrop-blur-xl">
            <div className="bg-white p-9 rounded-3xl max-w-sm w-full text-center shadow-2xl animate-in fade-in zoom-in duration-200">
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
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all active:scale-90"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col lg:flex-row overflow-y-auto lg:overflow-visible">
          {/* Form side */}
          <div className="w-full lg:w-[42%] flex items-center justify-center p-4 sm:p-7 lg:p-10">
            <div className="w-full max-w-[360px] mx-auto">
              
              {/* Logo / Header */}
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                {!logoFailed ? (
                  <img
                    src={LOGO_URL}
                    alt="DzD Marketing"
                    className="h-7 sm:h-8 w-auto"
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                )}
              </div>

              {error && (
                <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-[12px] sm:text-[13px] font-medium animate-in fade-in duration-150">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">
                {/* Email field */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-semibold text-[#151717] mb-1">Email</label>
                  <div className="flex items-center gap-2.5 h-[44px] sm:h-[48px] px-3.5 rounded-xl border-[1.5px] border-[#ecedec] focus-within:border-[#2d79f3] bg-white transition-all">
                    <svg height={18} viewBox="0 0 32 32" width={18} xmlns="http://www.w3.org/2000/svg" className="text-slate-400 shrink-0">
                      <g id="Layer_3" data-name="Layer 3">
                        <path fill="currentColor" d="m30.853 13.87a15 15 0 0 0 -29.729 4.082 15.1 15.1 0 0 0 12.876 12.918 15.6 15.6 0 0 0 2.016.13 14.85 14.85 0 0 0 7.715-2.145 1 1 0 1 0 -1.031-1.711 13.007 13.007 0 1 1 5.458-6.529 2.149 2.149 0 0 1 -4.158-.759v-10.856a1 1 0 0 0 -2 0v1.726a8 8 0 1 0 .2 10.325 4.135 4.135 0 0 0 7.83.274 15.2 15.2 0 0 0 .823-7.455zm-14.853 8.13a6 6 0 1 1 6-6 6.006 6.006 0 0 1 -6 6z" />
                      </g>
                    </svg>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full h-full bg-transparent outline-none text-[13px] sm:text-[14px] text-slate-900 placeholder:text-slate-400"
                      placeholder="Enter your Email"
                    />
                  </div>
                </div>

                {/* Password field */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-semibold text-[#151717] mb-1">Password</label>
                  <div className="flex items-center gap-2.5 h-[44px] sm:h-[48px] px-3.5 rounded-xl border-[1.5px] border-[#ecedec] focus-within:border-[#2d79f3] bg-white transition-all">
                    <svg height={18} viewBox="-64 0 512 512" width={18} xmlns="http://www.w3.org/2000/svg" className="text-slate-400 shrink-0">
                      <path fill="currentColor" d="m336 512h-288c-26.453125 0-48-21.523438-48-48v-224c0-26.476562 21.546875-48 48-48h288c26.453125 0 48 21.523438 48 48v224c0 26.476562-21.546875 48-48 48zm-288-288c-8.8125 0-16 7.167969-16 16v224c0 8.832031 7.1875 16 16 16h288c8.8125 0 16-7.167969 16-16v-224c0-8.832031-7.1875-16-16-16zm0 0" />
                      <path fill="currentColor" d="m304 224c-8.832031 0-16-7.167969-16-16v-80c0-52.929688-43.070312-96-96-96s-96 43.070312-96 96v80c0 8.832031-7.167969 16-16 16s-16-7.167969-16-16v-80c0-70.59375 57.40625-128 128-128s128 57.40625 128 128v80c0 8.832031-7.167969 16-16 16zm0 0" />
                    </svg>
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full h-full bg-transparent outline-none text-[13px] sm:text-[14px] text-slate-900 placeholder:text-slate-400"
                      placeholder="Enter your Password"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600 shrink-0 p-1">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Remember me & Forgot password */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    Remember me
                  </label>
                  <button type="button" onClick={handleRestoreClick} className="text-[13px] font-medium text-[#2d79f3] hover:underline">
                    Forgot password?
                  </button>
                </div>

                {/* Cloudflare Turnstile mount point (Perfected & Scaled for Mobile/Desktop) */}
                <div className={`w-full flex justify-center py-1 overflow-hidden rounded-xl bg-slate-50 border border-slate-200/80 transition-all ${captchaError ? 'ring-2 ring-red-400 border-red-300' : ''}`}>
                  <div className="transform scale-[0.88] sm:scale-100 origin-center">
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

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[46px] sm:h-[48px] bg-[#151717] hover:bg-[#252727] text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed shadow-md"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Sign In'}
                </button>
              </form>

              {/* Sign up link */}
              <p className="text-center text-[13px] text-black my-3.5">
                Don't have an account?{' '}
                <span onClick={onSwitchToSignup} className="font-medium text-[#2d79f3] cursor-pointer hover:underline">
                  Sign Up
                </span>
              </p>

              {/* Or With divider */}
              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-[13px] font-normal">
                  <span className="bg-white px-3 text-black">Or With</span>
                </div>
              </div>

              {/* Social Login Buttons */}
              <div className="grid grid-cols-2 gap-2.5 mt-3">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="h-[44px] sm:h-[46px] border border-[#ededef] rounded-xl flex items-center justify-center gap-2 font-medium text-slate-700 hover:border-[#2d79f3] bg-white transition-all text-[13px] disabled:opacity-70 cursor-pointer shadow-sm"
                >
                  {googleLoading ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <>
                      <svg version="1.1" width={18} id="Layer_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                        <path style={{fill: '#FBBB00'}} d="M113.47,309.408L95.648,375.94l-65.139,1.378C11.042,341.211,0,299.9,0,256 c0-42.451,10.324-82.483,28.624-117.732h0.014l57.992,10.632l25.404,57.644c-5.317,15.501-8.215,32.141-8.215,49.456 C103.821,274.792,107.225,292.797,113.47,309.408z" />
                        <path style={{fill: '#518EF8'}} d="M507.527,208.176C510.467,223.662,512,239.655,512,256c0,18.328-1.927,36.206-5.598,53.451 c-12.462,58.683-45.025,109.925-90.134,146.187l-0.014-0.014l-73.044-3.727l-10.338-64.535 c29.932-17.554,53.324-45.025,65.646-77.911h-136.89V208.176h138.887L507.527,208.176L507.527,208.176z" />
                        <path style={{fill: '#28B446'}} d="M416.253,455.624l0.014,0.014C372.396,490.901,316.666,512,256,512 c-97.491,0-182.252-54.491-225.491-134.681l82.961-67.91c21.619,57.698,77.278,98.771,142.53,98.771 c28.047,0,54.323-7.582,76.87-20.818L416.253,455.624z" />
                        <path style={{fill: '#F14336'}} d="M419.404,58.936l-82.933,67.896c-23.335-14.586-50.919-23.012-80.471-23.012 c-66.729,0-123.429,42.957-143.965,102.724l-83.397-68.276h-0.014C71.23,56.123,157.06,0,256,0 C318.115,0,375.068,22.126,419.404,58.936z" />
                      </svg>
                      Google
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleAppleLogin}
                  disabled={appleLoading}
                  className="h-[44px] sm:h-[46px] border border-[#ededef] rounded-xl flex items-center justify-center gap-2 font-medium text-slate-700 hover:border-[#2d79f3] bg-white transition-all text-[13px] disabled:opacity-70 cursor-pointer shadow-sm"
                >
                  {appleLoading ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <>
                      <svg version="1.1" height={18} width={18} id="Capa_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22.773 22.773">
                        <g>
                          <g>
                            <path fill="currentColor" d="M15.769,0c0.053,0,0.106,0,0.162,0c0.13,1.606-0.483,2.806-1.228,3.675c-0.731,0.863-1.732,1.7-3.351,1.573 c-0.108-1.583,0.506-2.694,1.25-3.561C13.292,0.879,14.557,0.16,15.769,0z" />
                            <path fill="currentColor" d="M20.67,16.716c0,0.016,0,0.03,0,0.045c-0.455,1.378-1.104,2.559-1.896,3.655c-0.723,0.995-1.609,2.334-3.191,2.334 c-1.367,0-2.275-0.879-3.676-0.903c-1.482-0.024-2.297,0.735-3.652,0.926c-0.155,0-0.31,0-0.462,0 c-0.995-0.144-1.798-0.932-2.383-1.642c-1.725-2.098-3.058-4.808-3.306-8.276c0-0.34,0-0.679,0-1.019 c0.105-2.482,1.311-4.5,2.914-5.478c0.846-0.52,2.009-0.963,3.304-0.765c0.555,0.086,1.122,0.276,1.619,0.464 c0.471,0.181,1.06,0.502,1.618,0.485c0.378-0.011,0.754-0.208,1.135-0.347c1.116-0.403,2.21-0.865,3.652-0.648 c1.733,0.262,2.963,1.032,3.723,2.22c-1.466,0.933-2.625,2.339-2.427,4.74C17.818,14.688,19.086,15.964,20.67,16.716z" />
                          </g>
                        </g>
                      </svg>
                      Apple
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>

          {/* Brand side — desktop only */}
          <div className="hidden lg:flex lg:w-[58%] relative bg-gradient-to-br from-[#2b52ff] to-[#15298f] p-12 xl:p-16 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10 pointer-events-none" />
            <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-white/5 pointer-events-none" />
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

                {/* Floating overlay card */}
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
