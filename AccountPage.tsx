import React, { useState, useEffect, useRef } from 'react';
import {
  User, Mail, Lock, Key, Shield, Camera, Save, Copy, Check,
  X, AlertCircle, Loader2, Eye, EyeOff, Edit, Trash2,
  ArrowRight, Zap, Globe, Clock, Calendar, Link2, RefreshCw
} from 'lucide-react';
import { api } from './src/services/api';
import SupportPinCard from './components/SupportPinCard';

// ─── Types ──────────────────────────────────────────────────────────────────
interface UserData {
  uid: string;
  email: string;
  username: string;
  fullName: string;
  photoURL?: string;
  onboarded: boolean;
  isReseller: boolean;
  hasApiKey: boolean;
  apiKey?: string;
  apiKeyCreatedAt?: string;
  apiKeyExpiresAt?: string;
  createdAt: string;
}

interface ApiKeyData {
  apiKey: string;
  expiresAt: string;
  createdAt: string;
}

const DEFAULT_AVATAR = 'https://res.cloudinary.com/dbn1nlna6/image/upload/v1779656836/man_xkxvar.png';

// ─── Component ─────────────────────────────────────────────────────────────
export default function AccountPageView({ user, scrollContainerRef }: any) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userData, setUserData] = useState<UserData | null>(user || null);
  const [loading, setLoading] = useState(!user);
  const [saving, setSaving] = useState(false);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    username: user?.username || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // API Key state
  const [apiKeyData, setApiKeyData] = useState<ApiKeyData | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);

  // ── Fetch user data ──────────────────────────────────────────────────────
  useEffect(() => {
    if (user) {
      setUserData(user);
      setFormData({
        fullName: user.fullName || '',
        username: user.username || '',
        email: user.email || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setLoading(false);
      
      // If user already has an API key, fetch it
      if (user.hasApiKey) {
        fetchApiKey();
      }
    }
  }, [user]);

  // ── Fetch API key ────────────────────────────────────────────────────────
  const fetchApiKey = async () => {
    try {
      const response = await api.getApiKey();
      if (response && response.apiKey) {
        setApiKeyData({
          apiKey: response.apiKey,
          expiresAt: response.expiresAt,
          createdAt: response.createdAt
        });
      }
    } catch (error) {
      console.error('Error fetching API key:', error);
    }
  };

  // ── Handle form changes ──────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ── Update profile ──────────────────────────────────────────────────────
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const updateData: any = {
        fullName: formData.fullName,
        username: formData.username
      };

      const response = await api.updateProfile(updateData);
      if (response.success) {
        setSuccess('Profile updated successfully');
        const updatedUser = { ...userData, ...updateData };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUserData(updatedUser);
        setEditing(false);
      } else {
        setError(response.message || 'Failed to update profile');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Change Password ──────────────────────────────────────────────────────
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    // Validation
    if (formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      setSaving(false);
      return;
    }
    if (formData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      setSaving(false);
      return;
    }

    try {
      const response = await api.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });
      if (response.success) {
        setSuccess('Password changed successfully');
        setFormData(prev => ({
          ...prev,
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        }));
      } else {
        setError(response.message || 'Failed to change password');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Generate API key ────────────────────────────────────────────────────
  const handleGenerateApiKey = async () => {
    setGeneratingKey(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.generateApiKey();
      if (response.success) {
        setApiKeyData({
          apiKey: response.apiKey,
          expiresAt: response.expiresAt,
          createdAt: response.createdAt
        });
        setShowApiKey(true);
        setSuccess('API key generated successfully');
        const updatedUser = { ...userData, hasApiKey: true };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUserData(updatedUser);
      } else {
        setError(response.message || 'Failed to generate API key');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setGeneratingKey(false);
    }
  };

  // ── Revoke API key ──────────────────────────────────────────────────────
  const handleRevokeApiKey = async () => {
    if (!confirm('Are you sure you want to revoke your API key? This will immediately disable all API access.')) {
      return;
    }

    setGeneratingKey(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.revokeApiKey();
      if (response.success) {
        setApiKeyData(null);
        setShowApiKey(false);
        setSuccess('API key revoked successfully');
        const updatedUser = { ...userData, hasApiKey: false };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUserData(updatedUser);
      } else {
        setError(response.message || 'Failed to revoke API key');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setGeneratingKey(false);
    }
  };

  // ── Copy API key ────────────────────────────────────────────────────────
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // ── Format date ──────────────────────────────────────────────────────────
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  };

  // ── Mask API key ────────────────────────────────────────────────────────
  const maskApiKey = (key: string) => {
    if (!key) return '';
    if (showApiKey) return key;
    return key.substring(0, 4) + '••••••••••••••••••••••••••••••••';
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-slate-500 dark:text-slate-400 font-medium">Loading account data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in pb-12">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-900 dark:to-blue-800 rounded-3xl p-8 mb-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-black text-white tracking-tighter mb-2">
            Account Settings
          </h1>
          <p className="text-blue-100 font-medium">
            Manage your profile, API keys, and account preferences
          </p>
        </div>
      </div>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ── Profile Card ──────────────────────────────────────────────── */}
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative group mb-4">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 p-0.5">
                    <div className="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={userData?.photoURL || DEFAULT_AVATAR}
                        alt={userData?.fullName || userData?.username}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = DEFAULT_AVATAR;
                        }}
                      />
                    </div>
                  </div>
                </div>

                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {userData?.fullName || userData?.username}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  @{userData?.username}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-600">
                    {userData?.isReseller ? 'Reseller' : 'User'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-blue-500/20 bg-blue-500/10 text-blue-600">
                    Member since {new Date(userData?.createdAt || Date.now()).getFullYear()}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-white/5">
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      API Access
                    </span>
                    <span className={`text-[10px] font-black px-3 py-1 rounded-full ${
                      userData?.hasApiKey
                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                    }`}>
                      {userData?.hasApiKey ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Email Verified
                    </span>
                    <span className="text-[10px] font-black text-emerald-600 flex items-center gap-1">
                      <Check size={12} /> Verified
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Account Status
                    </span>
                    <span className="text-[10px] font-black text-emerald-600">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Change Password Card ────────────────────────────────────── */}
            <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6 mt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-500">
                  <Lock size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Change Password</h3>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-500 shrink-0" />
                  <p className="text-red-500 text-sm font-medium">{error}</p>
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2">
                  <Check size={16} className="text-emerald-500 shrink-0" />
                  <p className="text-emerald-500 text-sm font-medium">{success}</p>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                    Current Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      type="password"
                      name="currentPassword"
                      value={formData.currentPassword}
                      onChange={handleChange}
                      required
                      className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl pl-11 pr-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                      placeholder="Enter current password"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleChange}
                      required
                      className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl pl-11 pr-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                      placeholder="Enter new password"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl pl-11 pr-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black h-12 rounded-xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] text-xs uppercase tracking-widest disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      <Lock size={16} />
                      Change Password
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* ── Settings Form ────────────────────────────────────────────── */}
          <div className="lg:col-span-8">
            <div className="space-y-6">

              {/* Personal Information */}
              <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600">
                      <User size={20} />
                    </div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">Personal Information</h3>
                  </div>
                  <button
                    onClick={() => setEditing(!editing)}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                      editing
                        ? 'bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {editing ? 'Cancel' : 'Edit'}
                  </button>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2">
                    <AlertCircle size={16} className="text-red-500 shrink-0" />
                    <p className="text-red-500 text-sm font-medium">{error}</p>
                  </div>
                )}

                {success && (
                  <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2">
                    <Check size={16} className="text-emerald-500 shrink-0" />
                    <p className="text-emerald-500 text-sm font-medium">{success}</p>
                  </div>
                )}

                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl px-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                        Username
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        disabled={!editing}
                        className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl px-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 ml-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      disabled
                      className="w-full h-12 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl px-4 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>

                </form>
              </div>

              <SupportPinCard />

              {/* ── API Key Management ────────────────────────────────────── */}
              <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600/10 rounded-xl flex items-center justify-center text-purple-600">
                      <Key size={20} />
                    </div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">API Access</h3>
                  </div>
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full ${
                    userData?.hasApiKey
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                  }`}>
                    {userData?.hasApiKey ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {apiKeyData ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                            Your API Key
                          </label>
                          <div className="flex items-center gap-2">
                            <code className="font-mono text-sm break-all bg-white dark:bg-[#020617] px-4 py-2 rounded-lg border border-slate-200 dark:border-white/5 flex-1">
                              {maskApiKey(apiKeyData.apiKey)}
                            </code>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Created</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-1">
                          {formatDate(apiKeyData.createdAt)}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                        <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Expires</p>
                        <p className={`text-sm font-bold mt-1 ${
                          new Date(apiKeyData.expiresAt) < new Date()
                            ? 'text-red-500'
                            : 'text-emerald-600'
                        }`}>
                          {formatDate(apiKeyData.expiresAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleRevokeApiKey}
                      disabled={generatingKey}
                      className="w-full px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 font-black text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {generatingKey ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>
                          <Trash2 size={16} />
                          Revoke API Key
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto bg-purple-600/10 rounded-full flex items-center justify-center mb-4">
                      <Shield size={24} className="text-purple-600" />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                      Generate an API key to access our services programmatically
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                      Your API key will be valid for 90 days
                    </p>
                    <button
                      onClick={handleGenerateApiKey}
                      disabled={generatingKey}
                      className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 mx-auto disabled:opacity-50 transition-all"
                    >
                      {generatingKey ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>
                          <Key size={16} />
                          Generate API Key
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* ── Account Activity ──────────────────────────────────────── */}
              <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-slate-500/10 rounded-xl flex items-center justify-center text-slate-500">
                    <Clock size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">Account Activity</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-3">
                      <Calendar size={16} className="text-slate-400" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Account Created</p>
                        <p className="text-xs text-slate-500">Joined DzD Marketing</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {formatDate(userData?.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-3">
                      <Globe size={16} className="text-slate-400" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Reseller Status</p>
                        <p className="text-xs text-slate-500">{userData?.isReseller ? 'Active Reseller' : 'Standard User'}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-black px-3 py-1 rounded-full ${
                      userData?.isReseller
                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                    }`}>
                      {userData?.isReseller ? 'Reseller' : 'User'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                    <div className="flex items-center gap-3">
                      <Link2 size={16} className="text-slate-400" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">API Access</p>
                        <p className="text-xs text-slate-500">{userData?.hasApiKey ? 'API Key Active' : 'No API Key'}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-black px-3 py-1 rounded-full ${
                      userData?.hasApiKey
                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                    }`}>
                      {userData?.hasApiKey ? 'Active' : 'Inactive'}
                    </span>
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
