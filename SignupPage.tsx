import React, { useState, useEffect, useRef } from "react";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Check,
  Zap,
  ArrowRight,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
  Info,
  Shield
} from "lucide-react";
import {
  createUserWithEmailAndPassword,
  signInWithCredential,
  GoogleAuthProvider,
  signOut
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { useNavigate } from "react-router-dom";
import Turnstile from 'react-turnstile';

// Custom Toast Component with fixed mobile alignment
const Toast = ({ message, type, onClose }: { 
  message: string; 
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-400" />,
    error: <AlertCircle className="w-5 h-5 text-red-400" />,
    info: <Info className="w-5 h-5 text-blue-400" />
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200'
  };

  const textColors = {
    success: 'text-green-800',
    error: 'text-red-800',
    info: 'text-blue-800'
  };

  return (
    <div className={`fixed left-1/2 -translate-x-1/2 top-6 z-[9999] w-[calc(100%-32px)] sm:left-auto sm:right-6 sm:translate-x-0 sm:w-full max-w-sm ${bgColors[type]} border rounded-xl shadow-lg animate-slide-in`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {icons[type]}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-bold ${textColors[type]} break-words`}>{message}</p>
          </div>
          <button 
            onClick={onClose} 
            className={`flex-shrink-0 ml-2 ${textColors[type]} hover:opacity-70 transition-opacity`}
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default function SignupPage({
  onSignup,
  onClose,
  onSwitchToLogin,
}: {
  onSignup: (u: any) => void;
  onClose: () => void;
  onSwitchToLogin: () => void;
}) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const turnstileRef = useRef(null);
  const navigate = useNavigate();

  // Get environment variables
  const siteKey = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const googleClientSecret = import.meta.env.VITE_GOOGLE_CLIENT_SECRET;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  // Custom toast functions
  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  };

  const hideToast = () => {
    setToast(null);
  };

  // Firebase error message handler
  const getFirebaseErrorMessage = (errorCode: string) => {
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Please login or use a different email.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters long.';
      case 'auth/operation-not-allowed':
        return 'This signup method is currently disabled. Please try another method.';
      case 'auth/popup-closed-by-user':
        return 'Signup popup was closed. Please try again.';
      case 'auth/popup-blocked':
        return 'Signup popup was blocked by your browser. Please allow popups and try again.';
      case 'auth/cancelled-popup-request':
        return 'Signup was cancelled. Please try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection and try again.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact support.';
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with the same email but different sign-in method.';
      default:
        return 'An error occurred during signup. Please try again.';
    }
  };

  const verifyCaptcha = async (token: string) => {
    try {
      const response = await fetch('/api/verify-captcha', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });
      
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Captcha verification failed:', error);
      return false;
    }
  };

  const handleAuthSuccess = async () => {
    try {
      await signOut(auth);
      setSuccess(true);
      showToast('Account created successfully! Redirecting to login...', 'success');
      setTimeout(() => {
        onClose();
        onSwitchToLogin();
        setSuccess(false);
        setLoading(false);
      }, 2000);
    } catch (error) {
      console.error("Error signing out:", error);
      setSuccess(true);
      showToast('Account created! Redirecting to login...', 'success');
      setTimeout(() => {
        onClose();
        onSwitchToLogin();
        setSuccess(false);
        setLoading(false);
      }, 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate captcha first
    if (!captchaToken) {
      showToast('Please complete the security check', 'error');
      setCaptchaError(true);
      return;
    }
    
    // Custom form validations
    if (password !== confirmPassword) {
      showToast('Passwords do not match! Please check and try again.', 'error');
      return;
    }
    
    if (!agreed) {
      showToast('Please accept the Terms of Service to proceed.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return;
    }

    if (!username.match(/^[a-zA-Z0-9_]{3,20}$/)) {
      showToast('Username must be 3-20 characters and can only contain letters, numbers, and underscores.', 'error');
      return;
    }

    setLoading(true);
    
    try {
      // Verify captcha with backend
      const isValidCaptcha = await verifyCaptcha(captchaToken);
      
      if (!isValidCaptcha) {
        showToast('Security check failed. Please try again.', 'error');
        setCaptchaToken(null);
        setLoading(false);
        return;
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const userData = { 
        fullName, 
        username, 
        email, 
        onboarded: false, 
        createdAt: new Date().toISOString() 
      };
      await setDoc(doc(db, 'users', userCredential.user.uid), userData);
      await handleAuthSuccess();
    } catch (error: any) {
      const errorMessage = getFirebaseErrorMessage(error.code);
      showToast(errorMessage, 'error');
      setLoading(false);
      setCaptchaToken(null); // Reset captcha on error
    }
  };

  const handleGoogleSignup = async () => {
    // Validate captcha first
    if (!captchaToken) {
      showToast('Please complete the security check', 'error');
      setCaptchaError(true);
      return;
    }

    setLoading(true);
    
    try {
      // Verify captcha with backend
      const isValidCaptcha = await verifyCaptcha(captchaToken);
      
      if (!isValidCaptcha) {
        showToast('Security check failed. Please try again.', 'error');
        setCaptchaToken(null);
        setLoading(false);
        return;
      }

      // Initialize Google OAuth
      const client = google.accounts.oauth2.initCodeClient({
        client_id: googleClientId,
        scope: 'email profile openid',
        ux_mode: 'popup',
        callback: async (response) => {
          if (response.code) {
            try {
              // Exchange code for tokens
              const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                  code: response.code,
                  client_id: googleClientId,
                  client_secret: googleClientSecret,
                  redirect_uri: 'postmessage',
                  grant_type: 'authorization_code',
                }),
              });

              const tokens = await tokenResponse.json();
              
              // Create Firebase credential with the ID token
              const credential = GoogleAuthProvider.credential(tokens.id_token);
              
              // Sign in to Firebase with the credential
              const userCredential = await signInWithCredential(auth, credential);
              
              // Check if user exists in Firestore
              const userRef = doc(db, 'users', userCredential.user.uid);
              const userDoc = await getDoc(userRef);
              
              const userData = {
                fullName: userCredential.user.displayName || '',
                username: userCredential.user.email?.split('@')[0] || '',
                email: userCredential.user.email || '',
                photoURL: userCredential.user.photoURL || '',
                onboarded: false,
                lastLogin: new Date().toISOString(),
                provider: 'google'
              };

              if (!userDoc.exists()) {
                await setDoc(userRef, {
                  ...userData,
                  createdAt: new Date().toISOString()
                });
              } else {
                await setDoc(userRef, userData, { merge: true });
              }
              
              showToast('Successfully signed up with Google! Redirecting...', 'success');
              setTimeout(() => {
                onClose();
                navigate('/dashboard');
              }, 1500);
              
            } catch (exchangeError) {
              console.error('Token exchange failed:', exchangeError);
              showToast('Google sign-up failed. Please try again.', 'error');
              setLoading(false);
            }
          }
        },
        error_callback: (error) => {
          console.error('Google OAuth error:', error);
          showToast('Google sign-up failed. Please try again.', 'error');
          setLoading(false);
        }
      });

      client.requestCode();

    } catch (error: any) {
      const errorMessage = getFirebaseErrorMessage(error.code);
      showToast(errorMessage, 'error');
      setLoading(false);
      setCaptchaToken(null);
    }
  };

  const onCaptchaVerify = (token: string) => {
    setCaptchaToken(token);
    setCaptchaError(false);
  };

  const onCaptchaExpire = () => {
    setCaptchaToken(null);
  };

  const onCaptchaError = () => {
    setCaptchaError(true);
    showToast('Security check failed. Please try again.', 'error');
  };

  return (
    <>
      {/* Toast Container */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={hideToast} 
        />
      )}

      {/* Add animation styles */}
      <style>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>

      <div className="fixed inset-0 z-[150] flex items-start lg:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
        {/* Background Overlay Click to Close */}
        <div className="fixed inset-0 cursor-pointer" onClick={onClose} />

        <div className="relative w-full sm:w-auto sm:max-w-5xl bg-white sm:rounded-[2.5rem] shadow-2xl overflow-y-auto sm:overflow-hidden animate-scale-in my-0 sm:my-8">
          {/* Desktop Close Button */}
          <button 
            onClick={onClose} 
            className="hidden sm:flex absolute top-6 right-6 z-20 w-10 h-10 rounded-full bg-slate-50 border border-slate-100 items-center justify-center text-slate-900 hover:bg-slate-100 transition-all"
          >
            <X size={20} />
          </button>

          {/* Mobile Close Button */}
          <button 
            onClick={onClose} 
            className="sm:hidden absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-900 hover:bg-slate-100 transition-all"
          >
            <X size={20} />
          </button>

          <div className="flex flex-col lg:flex-row h-full sm:h-auto">
            {/* Brand Side - Desktop Only */}
            <div className="hidden lg:flex lg:w-5/12 bg-slate-50 border-r border-slate-100 flex-col p-16 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full opacity-30 mesh-bg">
                <div className="blob top-0 left-0 bg-blue-200"></div>
              </div>
              <div className="relative z-10 flex flex-col h-full justify-center">
                <div className="flex items-center gap-2 mb-12">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg">
                    <Zap size={24} fill="white" />
                  </div>
                  <span className="text-xl font-bold text-slate-900 uppercase tracking-tight">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                </div>
                <h1 className="text-5xl font-black text-slate-900 leading-[1.1] mb-12 tracking-tighter">
                  Elevate your<br />social presence<br />
                  <span className="text-blue-600">instantly.</span>
                </h1>
                <div className="space-y-4">
                  {['Instant Delivery', '24/7 Support', 'Secure Payments'].map((t, i) => (
                    <div key={i} className="flex items-center gap-3 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      <Check size={14} className="text-blue-600" /> {t}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Form Side */}
            <div className="w-full lg:w-7/12 flex items-start lg:items-center justify-center p-6 sm:p-8 lg:p-16 min-h-screen lg:min-h-0 overflow-y-auto">
              <div className="w-full max-w-md mx-auto py-8 lg:py-0">
                {/* Mobile Header Branding */}
                <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md">
                    <Zap size={20} fill="white" />
                  </div>
                  <span className="text-lg font-bold text-slate-900 uppercase tracking-tight">
                    DzD <span className="text-blue-600">Marketing</span>
                  </span>
                </div>
                
                <div className="mb-8 text-center lg:text-left">
                  <h2 className="text-3xl lg:text-4xl font-black text-slate-900 mb-2 tracking-tighter">
                    Create Account
                  </h2>
                  <p className="text-slate-400 font-bold text-[11px] uppercase tracking-[0.2em]">
                    Join the elite marketing ecosystem
                  </p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          required
                          type="text"
                          value={fullName}
                          onChange={e => setFullName(e.target.value)}
                          className="w-full h-12 sm:h-12 bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm placeholder:text-slate-400"
                          placeholder="Name"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">
                        Username
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">@</span>
                        <input
                          required
                          type="text"
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          className="w-full h-12 sm:h-12 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm placeholder:text-slate-400"
                          placeholder="username"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full h-12 sm:h-12 bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm placeholder:text-slate-400"
                        placeholder="mail@example.com"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          required
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          className="w-full h-12 sm:h-12 bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-12 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm placeholder:text-slate-400"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          required
                          type="password"
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          className={`w-full h-12 sm:h-12 bg-slate-50 border rounded-xl pl-11 pr-4 text-slate-900 outline-none transition-all text-sm ${
                            confirmPassword && password !== confirmPassword
                              ? 'border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-red-500'
                              : 'border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                          }`}
                          placeholder="••••••••"
                        />
                      </div>
                      {confirmPassword && password !== confirmPassword && (
                        <p className="mt-1.5 text-[10px] font-bold text-red-500 uppercase tracking-wider ml-1">
                          Passwords do not match
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Cloudflare Turnstile CAPTCHA */}
                  <div className="flex justify-center my-2">
                    <div 
                      style={captchaError ? {
                        border: '2px solid #ef4444',
                        borderRadius: '8px',
                        animation: 'shake 0.5s ease-in-out'
                      } : {}}
                    >
                      <Turnstile
                        ref={turnstileRef}
                        sitekey={siteKey}
                        onVerify={onCaptchaVerify}
                        onExpire={onCaptchaExpire}
                        onError={onCaptchaError}
                        theme="light"
                        className="scale-90 sm:scale-100"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 py-2 cursor-pointer select-none" onClick={() => setAgreed(!agreed)}>
                    <div className={`w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-all ${
                      agreed ? 'bg-blue-600 border-blue-600' : 'border-slate-300 bg-white hover:border-blue-400'
                    }`}>
                      {agreed && <Check size={12} className="text-white" strokeWidth={4} />}
                    </div>
                    <span className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
                      Accept <span className="text-blue-600">Terms of Service</span>
                    </span>
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black h-12 sm:h-12 rounded-xl shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] text-xs uppercase tracking-widest disabled:opacity-70 disabled:cursor-not-allowed mt-2"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Shield size={16} />
                        Create Account
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200"></div>
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase font-black">
                      <span className="bg-white px-4 text-slate-400 tracking-[0.2em]">OR</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleGoogleSignup}
                    disabled={loading}
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center gap-3 font-semibold text-slate-700 hover:bg-slate-50 transition-all text-xs uppercase tracking-wider disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Sign up with Google
                  </button>
                  
                  <p className="mt-8 text-center text-[11px] font-bold uppercase tracking-widest text-slate-400 pb-4 lg:pb-0">
                    Already have an account?{' '}
                    <button
                      onClick={onSwitchToLogin}
                      className="font-black text-blue-600 hover:text-blue-700 underline underline-offset-4 transition-colors"
                    >
                      LOGIN
                    </button>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Success Overlay - For Form Signup Only */}
        {success && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl animate-fade-in">
            <div className="absolute inset-0 bg-black/60" onClick={(e) => e.stopPropagation()} />
            
            <div className="relative z-[210] w-full max-w-[320px] sm:max-w-md mx-auto">
              <div className="bg-gradient-to-br from-white/10 to-white/5 border border-white/20 backdrop-blur-2xl p-8 sm:p-10 rounded-3xl sm:rounded-[2.5rem] text-center shadow-[0_0_80px_rgba(37,99,235,0.3)] animate-scale-in">
                <div className="flex justify-center mb-6 sm:mb-8">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl sm:rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-blue-600/50 ring-4 ring-blue-600/20">
                    <Check size={36} className="sm:w-12 sm:h-12" strokeWidth={3} />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tighter uppercase">
                    Congratulations!
                  </h3>
                  
                  <div className="space-y-1">
                    <p className="text-blue-200/90 text-sm sm:text-base font-bold tracking-[0.2em] uppercase">
                      Account Created Successfully!
                    </p>
                    <p className="text-blue-200/70 text-xs sm:text-sm font-bold tracking-[0.2em] uppercase">
                      Redirecting to Login...
                    </p>
                  </div>
                  
                  <div className="flex justify-center mt-6">
                    <div className="w-12 h-12 rounded-full border-4 border-blue-600/20 border-t-blue-600 animate-spin" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
