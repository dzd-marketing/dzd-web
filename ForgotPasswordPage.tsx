import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, ShieldCheck, Zap, ArrowRight, Key, Lock, CheckCircle } from 'lucide-react';
import { auth, db } from './firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'email' | 'code' | 'newPassword'>('email');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [userId, setUserId] = useState('');
  const navigate = useNavigate();

  // Generate 6-digit random code
  const generateResetCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Send email via SMTP using your backend API
  const sendResetCodeEmail = async (email: string, code: string) => {
    try {
      const response = await fetch('/api/send-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Email send failed:', error);
      return false;
    }
  };

  // STEP 1: Check if email exists in Firestore
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Check if user exists in Firestore
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setError('No account found with this email address');
        setLoading(false);
        return;
      }

      // Get user ID
      const userDoc = querySnapshot.docs[0];
      setUserId(userDoc.id);

      // Generate reset code
      const code = generateResetCode();
      setResetCode(code);

      // Store reset code in Firestore with expiration (15 minutes)
      await fetch('/api/store-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: userDoc.id, 
          code, 
          expiresAt: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
        })
      });

      // Send email with reset code
      const emailSent = await sendResetCodeEmail(email, code);
      
      if (emailSent) {
        setSuccess('Reset code sent to your email!');
        setStep('code');
      } else {
        setError('Failed to send email. Please try again.');
      }

    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify reset code
  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Verify code from Firestore
      const response = await fetch('/api/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code })
      });

      const data = await response.json();

      if (data.valid) {
        setSuccess('Code verified! Please set your new password.');
        setStep('newPassword');
      } else {
        setError('Invalid or expired code');
      }
    } catch (err: any) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Set new password
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate passwords
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      // Update password in Firebase Auth and Firestore
      const response = await fetch('/api/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId, 
          email,
          newPassword,
          code: resetCode 
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Password updated successfully! Redirecting to login...');
        
        // Clear the reset code from Firestore
        await fetch('/api/clear-reset-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });

        // Redirect to login after 2 seconds
        setTimeout(() => navigate('/'), 2000);
      } else {
        setError(data.error || 'Failed to update password');
      }
    } catch (err: any) {
      setError('Password update failed');
    } finally {
      setLoading(false);
    }
  };

  // Render different steps
  const renderStep = () => {
    switch (step) {
      case 'email':
        return (
          <>
            <div className="mb-8 sm:mb-10 text-center sm:text-left">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
                Forgot Password?
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm sm:text-base leading-relaxed">
                Enter your email address and we'll send you a 6-digit code to reset your password.
              </p>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 ml-1">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                  <input 
                    required 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-2xl py-4 pl-12 pr-4 text-slate-900 dark:text-white focus:border-blue-600 outline-none transition-all font-medium text-sm" 
                    placeholder="mail@example.com" 
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-red-500 text-xs font-medium">{error}</p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] active:scale-[0.98] text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>Send Reset Code <ArrowRight size={20} /></>
                )}
              </button>
            </form>
          </>
        );

      case 'code':
        return (
          <>
            <div className="mb-8 sm:mb-10 text-center">
              <div className="w-16 h-16 bg-blue-600/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Key size={32} className="text-blue-600" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">Enter Reset Code</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                We've sent a 6-digit code to <span className="text-blue-600 font-bold">{email}</span>
              </p>
            </div>

            <form onSubmit={handleCodeSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                  6-Digit Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-4 text-center text-2xl font-black tracking-[0.5em] text-slate-900 dark:text-white focus:border-blue-600 outline-none transition-all"
                  placeholder="000000"
                  required
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-red-500 text-xs font-medium">{error}</p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading || code.length !== 6} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>Verify Code <ArrowRight size={20} /></>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStep('email')}
                className="w-full text-center text-sm text-slate-500 hover:text-blue-600 transition-colors"
              >
                ← Back to email
              </button>
            </form>
          </>
        );

      case 'newPassword':
        return (
          <>
            <div className="mb-8 sm:mb-10 text-center">
              <div className="w-16 h-16 bg-green-600/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock size={32} className="text-green-600" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">Create New Password</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Enter your new password below
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-4 text-slate-900 dark:text-white focus:border-blue-600 outline-none transition-all"
                    placeholder="••••••••"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-4 text-slate-900 dark:text-white focus:border-blue-600 outline-none transition-all"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-red-500 text-xs font-medium">{error}</p>
                </div>
              )}

              {success && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-500" />
                  <p className="text-green-500 text-xs font-medium">{success}</p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading || !newPassword || !confirmPassword} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>Update Password <ArrowRight size={20} /></>
                )}
              </button>
            </form>
          </>
        );
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-dark flex flex-col items-center justify-start sm:justify-center p-4 sm:p-8 pt-24 sm:pt-32 relative overflow-y-auto no-scrollbar transition-colors duration-300">
      {/* Background Effects */}
      <div className="mesh-bg opacity-20 dark:opacity-30">
        <div className="blob -top-20 -left-20 bg-blue-600"></div>
        <div className="blob bottom-0 right-0 bg-blue-400 dark:bg-indigo-900"></div>
      </div>

      <div className="w-full max-w-xl relative z-10 animate-scale-in my-auto">
        <div className="mb-6 text-center lg:hidden">
          <div className="inline-flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg">
              <Zap size={18} fill="white" />
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-tight">DzD <span className="text-blue-600">Marketing</span></span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#050b1a] rounded-[2rem] sm:rounded-[2.5rem] border border-slate-200 dark:border-white/5 shadow-2xl dark:shadow-3xl p-6 sm:p-10 md:p-12 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 dark:bg-blue-600/10 blur-3xl rounded-full -mr-16 -mt-16 pointer-events-none"></div>
          
          <button 
            onClick={() => navigate('/')}
            className="group flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-white transition-colors mb-8 text-[10px] font-black uppercase tracking-widest"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Return to Login
          </button>

          {renderStep()}

          <div className="mt-10 sm:mt-12 pt-6 sm:pt-8 border-t border-slate-100 dark:border-white/5 text-center">
            <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest">
              Need help? <a href="#" className="text-blue-600 hover:underline">Contact Support</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
