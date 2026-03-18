import React, { useState, useEffect, useRef, useMemo } from 'react';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { parsePhoneNumberFromString, getCountries, getCountryCallingCode, AsYouType } from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';

// ─── Country list with flags, names, calling codes ───────────────────────────
const COUNTRY_DATA: { code: CountryCode; name: string; flag: string }[] = [
  { code: 'LK', name: 'Sri Lanka',         flag: '🇱🇰' },
  { code: 'IN', name: 'India',             flag: '🇮🇳' },
  { code: 'US', name: 'United States',     flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom',    flag: '🇬🇧' },
  { code: 'AU', name: 'Australia',         flag: '🇦🇺' },
  { code: 'CA', name: 'Canada',            flag: '🇨🇦' },
  { code: 'AE', name: 'UAE',               flag: '🇦🇪' },
  { code: 'SA', name: 'Saudi Arabia',      flag: '🇸🇦' },
  { code: 'SG', name: 'Singapore',         flag: '🇸🇬' },
  { code: 'MY', name: 'Malaysia',          flag: '🇲🇾' },
  { code: 'PK', name: 'Pakistan',          flag: '🇵🇰' },
  { code: 'BD', name: 'Bangladesh',        flag: '🇧🇩' },
  { code: 'NG', name: 'Nigeria',           flag: '🇳🇬' },
  { code: 'ZA', name: 'South Africa',      flag: '🇿🇦' },
  { code: 'KE', name: 'Kenya',             flag: '🇰🇪' },
  { code: 'GH', name: 'Ghana',             flag: '🇬🇭' },
  { code: 'PH', name: 'Philippines',       flag: '🇵🇭' },
  { code: 'ID', name: 'Indonesia',         flag: '🇮🇩' },
  { code: 'BR', name: 'Brazil',            flag: '🇧🇷' },
  { code: 'MX', name: 'Mexico',            flag: '🇲🇽' },
  { code: 'AR', name: 'Argentina',         flag: '🇦🇷' },
  { code: 'CO', name: 'Colombia',          flag: '🇨🇴' },
  { code: 'DE', name: 'Germany',           flag: '🇩🇪' },
  { code: 'FR', name: 'France',            flag: '🇫🇷' },
  { code: 'IT', name: 'Italy',             flag: '🇮🇹' },
  { code: 'ES', name: 'Spain',             flag: '🇪🇸' },
  { code: 'NL', name: 'Netherlands',       flag: '🇳🇱' },
  { code: 'TR', name: 'Turkey',            flag: '🇹🇷' },
  { code: 'EG', name: 'Egypt',             flag: '🇪🇬' },
  { code: 'RU', name: 'Russia',            flag: '🇷🇺' },
  { code: 'JP', name: 'Japan',             flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea',       flag: '🇰🇷' },
  { code: 'CN', name: 'China',             flag: '🇨🇳' },
  { code: 'TH', name: 'Thailand',          flag: '🇹🇭' },
  { code: 'VN', name: 'Vietnam',           flag: '🇻🇳' },
  { code: 'QA', name: 'Qatar',             flag: '🇶🇦' },
  { code: 'KW', name: 'Kuwait',            flag: '🇰🇼' },
  { code: 'BH', name: 'Bahrain',           flag: '🇧🇭' },
  { code: 'OM', name: 'Oman',              flag: '🇴🇲' },
  { code: 'JO', name: 'Jordan',            flag: '🇯🇴' },
  { code: 'NZ', name: 'New Zealand',       flag: '🇳🇿' },
  { code: 'PT', name: 'Portugal',          flag: '🇵🇹' },
  { code: 'SE', name: 'Sweden',            flag: '🇸🇪' },
  { code: 'NO', name: 'Norway',            flag: '🇳🇴' },
  { code: 'DK', name: 'Denmark',           flag: '🇩🇰' },
  { code: 'FI', name: 'Finland',           flag: '🇫🇮' },
  { code: 'CH', name: 'Switzerland',       flag: '🇨🇭' },
  { code: 'AT', name: 'Austria',           flag: '🇦🇹' },
  { code: 'BE', name: 'Belgium',           flag: '🇧🇪' },
  { code: 'PL', name: 'Poland',            flag: '🇵🇱' },
  { code: 'UA', name: 'Ukraine',           flag: '🇺🇦' },
  { code: 'MV', name: 'Maldives',          flag: '🇲🇻' },
  { code: 'NP', name: 'Nepal',             flag: '🇳🇵' },
  { code: 'MM', name: 'Myanmar',           flag: '🇲🇲' },
  { code: 'KH', name: 'Cambodia',          flag: '🇰🇭' },
  { code: 'ET', name: 'Ethiopia',          flag: '🇪🇹' },
  { code: 'TZ', name: 'Tanzania',          flag: '🇹🇿' },
  { code: 'UG', name: 'Uganda',            flag: '🇺🇬' },
];

// Sort remaining countries from libphonenumber-js and append
const ALL_COUNTRIES: { code: CountryCode; name: string; flag: string; callingCode: string }[] = (() => {
  const known = new Set(COUNTRY_DATA.map(c => c.code));
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const rest = getCountries()
    .filter(c => !known.has(c))
    .map(c => {
      try {
        return {
          code: c,
          name: regionNames.of(c) || c,
          flag: c.split('').map(ch => String.fromCodePoint(0x1F1E6 + ch.charCodeAt(0) - 65)).join(''),
          callingCode: `+${getCountryCallingCode(c)}`,
        };
      } catch { return null; }
    })
    .filter(Boolean) as any[];

  return [
    ...COUNTRY_DATA.map(c => ({ ...c, callingCode: `+${getCountryCallingCode(c.code)}` })),
    ...rest.sort((a, b) => a.name.localeCompare(b.name)),
  ];
})();

// ─── Firestore helpers ────────────────────────────────────────────────────────
const COLLECTION = 'users'; // saves into the existing users collection

const hasSubmittedWhatsApp = async (uid: string): Promise<boolean> => {
  // Fast local check first
  if (localStorage.getItem(`wa_collected_${uid}`) === '1') return true;
  // Firestore check
  try {
    const snap = await getDoc(doc(db, COLLECTION, uid));
    if (snap.exists() && snap.data()?.whatsappNumber) {
      localStorage.setItem(`wa_collected_${uid}`, '1');
      return true;
    }
  } catch { /* network issue — show popup to be safe */ }
  return false;
};

const saveWhatsAppToFirestore = async (
  uid: string,
  data: { whatsappNumber: string; whatsappName: string; whatsappCountry: string; whatsappCollectedAt: string }
) => {
  const ref = doc(db, COLLECTION, uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, data);
  } else {
    await setDoc(ref, data, { merge: true });
  }
  localStorage.setItem(`wa_collected_${uid}`, '1');
};

// ─── Duplicate number check ───────────────────────────────────────────────────
// Queries the entire users collection for whatsappNumber == e164Number.
// Returns the uid of the existing owner, or null if number is free.
const isNumberAlreadyRegistered = async (
  e164Number: string,
  currentUid: string
): Promise<string | null> => {
  try {
    const q    = query(collection(db, COLLECTION), where('whatsappNumber', '==', e164Number));
    const snap = await getDocs(q);
    // Filter out current user's own doc (edge case: re-submitting same number)
    const others = snap.docs.filter(d => d.id !== currentUid);
    return others.length > 0 ? others[0].id : null;
  } catch {
    // If Firestore query fails (e.g. missing index), allow saving to not block user
    return null;
  }
};

// ─── Props ────────────────────────────────────────────────────────────────────
interface WhatsAppCollectPopupProps {
  user: { uid: string; email?: string; fullName?: string; name?: string } | null;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function WhatsAppCollectPopup({ user }: WhatsAppCollectPopupProps) {
  const [visible,        setVisible]        = useState(false);
  const [checking,       setChecking]       = useState(true);
  const [selectedCountry,setSelectedCountry]= useState(ALL_COUNTRIES[0]); // LK first
  const [countryOpen,    setCountryOpen]    = useState(false);
  const [phone,          setPhone]          = useState('');
  const [name,           setName]           = useState('');
  const [phoneError,     setPhoneError]     = useState('');
  const [nameError,      setNameError]      = useState('');
  const [saving,         setSaving]         = useState(false);
  const [saved,          setSaved]          = useState(false);

  const countryDropdownRef = useRef<HTMLDivElement>(null);
  const phoneInputRef      = useRef<HTMLInputElement>(null);
  const dropdownListRef    = useRef<HTMLDivElement>(null);

  // ── Check if already collected ────────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) { setChecking(false); setVisible(false); return; }
    setChecking(true);
    hasSubmittedWhatsApp(user.uid).then(has => {
      setChecking(false);
      if (!has) {
        setVisible(true);
        // Pre-fill name from user profile
        setName(user.fullName || user.name || '');
      }
    });
  }, [user?.uid]);

  // ── Close country dropdown on outside click ───────────────────────────────
  useEffect(() => {
    if (!countryOpen) return;
    const handler = (e: MouseEvent) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target as Node))
        setCountryOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [countryOpen]);

  // ── Lock body scroll when popup is open ───────────────────────────────────
  useEffect(() => {
    if (visible) document.body.style.overflow = 'hidden';
    else         document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [visible]);

  // ── Scroll selected country into view when dropdown opens ────────────────
  useEffect(() => {
    if (countryOpen && dropdownListRef.current) {
      const selectedButton = dropdownListRef.current.querySelector(`[data-country-code="${selectedCountry.code}"]`);
      if (selectedButton) {
        setTimeout(() => {
          selectedButton.scrollIntoView({ block: 'nearest' });
        }, 50);
      }
    }
  }, [countryOpen, selectedCountry.code]);

  // ── Format phone as-you-type ──────────────────────────────────────────────
  const handlePhoneChange = (raw: string) => {
    // Strip non-digits except leading +
    const cleaned = raw.replace(/[^\d]/g, '');
    const formatter = new AsYouType(selectedCountry.code);
    const formatted = formatter.input(`+${getCountryCallingCode(selectedCountry.code)}${cleaned}`);
    // Show only the national part (without calling code prefix)
    const national = formatted.replace(`+${getCountryCallingCode(selectedCountry.code)}`, '').trim();
    setPhone(cleaned);
    setPhoneError('');
  };

  // ── Formatted display value ───────────────────────────────────────────────
  const displayPhone = useMemo(() => {
    if (!phone) return '';
    const formatter = new AsYouType(selectedCountry.code);
    const full = formatter.input(`+${getCountryCallingCode(selectedCountry.code)}${phone}`);
    return full.replace(`+${getCountryCallingCode(selectedCountry.code)}`, '').trim();
  }, [phone, selectedCountry]);

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    let ok = true;

    if (!name.trim() || name.trim().length < 2) {
      setNameError('Please enter your full name (at least 2 characters)');
      ok = false;
    } else {
      setNameError('');
    }

    if (!phone) {
      setPhoneError('Please enter your WhatsApp number');
      ok = false;
    } else {
      const fullNumber = `+${getCountryCallingCode(selectedCountry.code)}${phone}`;
      const parsed = parsePhoneNumberFromString(fullNumber, selectedCountry.code);
      if (!parsed || !parsed.isValid()) {
        setPhoneError(`Invalid number for ${selectedCountry.name}. Please check and try again.`);
        ok = false;
      } else {
        setPhoneError('');
      }
    }
    return ok;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !user?.uid) return;

    setSaving(true);
    try {
      const fullNumber = `+${getCountryCallingCode(selectedCountry.code)}${phone}`;
      const parsed = parsePhoneNumberFromString(fullNumber, selectedCountry.code)!;
      const e164   = parsed.format('E.164'); // e.g. +94771234567

      // ── Duplicate number check ─────────────────────────────────────────
      const existingOwner = await isNumberAlreadyRegistered(e164, user.uid);
      if (existingOwner) {
        setPhoneError(
          'This WhatsApp number is already linked to another account. Please use a different number.'
        );
        setSaving(false);
        return;
      }
      // ──────────────────────────────────────────────────────────────────

      await saveWhatsAppToFirestore(user.uid, {
        whatsappNumber:      e164,
        whatsappName:        name.trim(),
        whatsappCountry:     selectedCountry.code,
        whatsappCollectedAt: new Date().toISOString(),
      });

      setSaved(true);
      setTimeout(() => setVisible(false), 1800);
    } catch (err) {
      setPhoneError('Failed to save. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Nothing to show ───────────────────────────────────────────────────────
  if (!visible || checking) return null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Styles ── */}
      <style>{`
        @keyframes wa-backdrop-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes wa-card-in {
          from { opacity: 0; transform: translateY(32px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)    scale(1);    }
        }
        @keyframes wa-tick-in {
          from { opacity: 0; transform: scale(0.4) rotate(-20deg); }
          to   { opacity: 1; transform: scale(1)   rotate(0deg);   }
        }
        @keyframes wa-ring-pulse {
          0%, 100% { box-shadow: 0 0 0 0   rgba(37,211,102,0.4); }
          50%       { box-shadow: 0 0 0 16px rgba(37,211,102,0);   }
        }
        .wa-backdrop  { animation: wa-backdrop-in 0.3s ease both; }
        .wa-card      { animation: wa-card-in     0.4s cubic-bezier(.22,1,.36,1) 0.05s both; }
        .wa-tick      { animation: wa-tick-in     0.5s cubic-bezier(.22,1,.36,1) both; }
        .wa-ring-pulse{ animation: wa-ring-pulse  1.8s ease-in-out infinite; }
        .wa-input:focus { border-color: #25d366 !important; box-shadow: 0 0 0 3px rgba(37,211,102,0.15); }
        .wa-btn-submit {
          background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
          transition: all 0.2s;
        }
        .wa-btn-submit:hover:not(:disabled) {
          background: linear-gradient(135deg, #20c25a 0%, #0e7a6d 100%);
          transform: translateY(-1px);
          box-shadow: 0 8px 24px rgba(37,211,102,0.35);
        }
        .wa-btn-submit:active:not(:disabled) { transform: translateY(0); }
        .wa-country-item:hover { background: rgba(37,211,102,0.08); }
        .wa-country-item.active { background: rgba(37,211,102,0.15); }
        
        /* Custom scrollbar for dropdown */
        .wa-country-list::-webkit-scrollbar {
          width: 6px;
        }
        .wa-country-list::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .wa-country-list::-webkit-scrollbar-thumb {
          background: #25d366;
          border-radius: 10px;
        }
        .wa-country-list::-webkit-scrollbar-thumb:hover {
          background: #128c7e;
        }
        .dark .wa-country-list::-webkit-scrollbar-track {
          background: #1f2937;
        }
      `}</style>

      {/* ── Backdrop — not clickable ── */}
      <div
        className="wa-backdrop fixed inset-0 z-[9990] bg-black/60 backdrop-blur-md"
        // intentionally no onClick — cannot be dismissed
      />

      {/* ── Modal card with improved top/bottom margins ── */}
      <div className="fixed inset-0 z-[9991] overflow-y-auto py-8 md:py-16">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="wa-card w-full max-w-md bg-white dark:bg-[#0d1117] rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-white/10 my-auto">

            {/* ── Header strip ── */}
            <div className="relative bg-gradient-to-br from-[#25d366] to-[#128c7e] px-8 pt-8 pb-10 overflow-hidden">
              {/* decorative circles */}
              <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10" />
              <div className="absolute -bottom-8 -left-4 w-24 h-24 rounded-full bg-white/10" />
              <div className="absolute top-4 right-16 w-10 h-10 rounded-full bg-white/10" />

              {/* WhatsApp icon */}
              <div className="relative w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4 wa-ring-pulse">
                <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
              </div>

              <h2 className="relative text-white font-black text-2xl leading-tight tracking-tight">
                One quick step<br />before you continue
              </h2>
              <p className="relative text-white/80 text-sm font-medium mt-1.5 leading-relaxed">
                Share your WhatsApp so we can send you order updates and exclusive offers directly.
              </p>
            </div>

            {/* ── Form with improved padding ── */}
            <div className="px-8 py-8">

              {saved ? (
                /* ── Success state ── */
                <div className="py-8 flex flex-col items-center justify-center text-center">
                  <div className="wa-tick w-20 h-20 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center mb-4">
                    <svg viewBox="0 0 24 24" className="w-10 h-10 stroke-green-500" fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">All set!</h3>
                  <p className="text-sm text-slate-500 font-medium">Your WhatsApp number has been saved.<br/>Redirecting you now...</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">

                  {/* Name field */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => { setName(e.target.value); setNameError(''); }}
                      placeholder="Your full name"
                      className={`wa-input w-full bg-slate-50 dark:bg-white/5 border-2 rounded-xl px-4 py-3.5 text-sm font-semibold outline-none transition-all text-slate-900 dark:text-white placeholder:text-slate-400 ${
                        nameError ? 'border-red-400' : 'border-slate-200 dark:border-white/10'
                      }`}
                    />
                    {nameError && (
                      <p className="mt-2 text-xs font-semibold text-red-500 flex items-center gap-1">
                        <svg className="w-3 h-3 shrink-0" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-.75 3.75a.75.75 0 011.5 0v3.5a.75.75 0 01-1.5 0v-3.5zm.75 7a.875.875 0 110-1.75.875.875 0 010 1.75z"/></svg>
                        {nameError}
                      </p>
                    )}
                  </div>

                  {/* WhatsApp number field */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">
                      WhatsApp Number <span className="text-red-500">*</span>
                    </label>

                    <div className={`flex items-stretch border-2 rounded-xl overflow-hidden transition-all ${
                      phoneError ? 'border-red-400' : 'border-slate-200 dark:border-white/10'
                    } focus-within:border-[#25d366] focus-within:shadow-[0_0_0_3px_rgba(37,211,102,0.15)] bg-slate-50 dark:bg-white/5`}>

                      {/* Country picker trigger */}
                      <div ref={countryDropdownRef} className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setCountryOpen(!countryOpen)}
                          className="flex items-center gap-2 px-3 py-3.5 h-full border-r-2 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        >
                          <span className="text-xl leading-none">{selectedCountry.flag}</span>
                          <span className="text-sm font-black text-slate-700 dark:text-white whitespace-nowrap">
                            {selectedCountry.callingCode}
                          </span>
                          <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${countryOpen ? 'rotate-180' : ''}`} viewBox="0 0 16 16" fill="currentColor">
                            <path d="M4.427 6.427l3.396 3.396a.25.25 0 00.354 0l3.396-3.396A.25.25 0 0011.396 6H4.604a.25.25 0 00-.177.427z"/>
                          </svg>
                        </button>

                        {/* Country dropdown - NO SEARCH BAR, just scrollable list */}
                        {countryOpen && (
                          <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-[9999] overflow-hidden">
                            {/* Header with count */}
                            <div className="p-3 border-b border-slate-100 dark:border-white/10 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-500/10 dark:to-emerald-500/10">
                              <p className="text-xs font-bold text-green-700 dark:text-green-400">
                                🌍 {ALL_COUNTRIES.length} countries available • Scroll to select
                              </p>
                            </div>
                            
                            {/* Scrollable list without search */}
                            <div 
                              ref={dropdownListRef}
                              className="wa-country-list max-h-80 overflow-y-auto py-2"
                              style={{ scrollBehavior: 'smooth' }}
                            >
                              {ALL_COUNTRIES.map(country => (
                                <button
                                  key={country.code}
                                  data-country-code={country.code}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCountry(country);
                                    setCountryOpen(false);
                                    setPhone('');
                                    setPhoneError('');
                                    phoneInputRef.current?.focus();
                                  }}
                                  className={`wa-country-item w-full flex items-center gap-3 px-4 py-3 transition-colors text-left ${
                                    selectedCountry.code === country.code 
                                      ? 'active bg-green-50 dark:bg-green-500/20 border-l-4 border-green-500' 
                                      : 'hover:bg-slate-50 dark:hover:bg-white/5'
                                  }`}
                                >
                                  <span className="text-2xl shrink-0">{country.flag}</span>
                                  <div className="flex-1 min-w-0">
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block truncate">
                                      {country.name}
                                    </span>
                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                      {country.code}
                                    </span>
                                  </div>
                                  <span className="text-sm font-black text-green-600 dark:text-green-400 shrink-0 ml-2">
                                    {country.callingCode}
                                  </span>
                                </button>
                              ))}
                            </div>
                            
                            {/* Quick scroll hint */}
                            <div className="p-2 border-t border-slate-100 dark:border-white/10 text-center">
                              <p className="text-xs text-slate-400 flex items-center justify-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                </svg>
                                Scroll for more countries
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Phone number input */}
                      <input
                        ref={phoneInputRef}
                        type="tel"
                        inputMode="numeric"
                        value={displayPhone}
                        onChange={e => handlePhoneChange(e.target.value)}
                        placeholder={`e.g. ${selectedCountry.code === 'LK' ? '71 234 5678' : selectedCountry.code === 'IN' ? '98765 43210' : selectedCountry.code === 'US' ? '(555) 000-0000' : '000 000 0000'}`}
                        className="flex-1 min-w-0 bg-transparent px-4 py-3.5 text-sm font-semibold outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                      />
                    </div>

                    {/* Phone hint / error */}
                    {phoneError ? (
                      <p className="mt-2 text-xs font-semibold text-red-500 flex items-center gap-1">
                        <svg className="w-3 h-3 shrink-0" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-.75 3.75a.75.75 0 011.5 0v3.5a.75.75 0 01-1.5 0v-3.5zm.75 7a.875.875 0 110-1.75.875.875 0 010 1.75z"/></svg>
                        {phoneError}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400 font-medium">
                        Enter without country code — {selectedCountry.name} ({selectedCountry.callingCode}) selected
                      </p>
                    )}
                  </div>

                  {/* Privacy note */}
                  <div className="flex items-start gap-2.5 p-4 bg-green-50 dark:bg-green-500/10 rounded-xl border border-green-100 dark:border-green-500/20">
                    <svg className="w-4 h-4 text-green-500 mt-0.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm3.854 5.146a.5.5 0 010 .708l-4 4a.5.5 0 01-.708 0l-2-2a.5.5 0 01.708-.708L7.5 9.793l3.646-3.647a.5.5 0 01.708 0z"/>
                    </svg>
                    <p className="text-xs text-green-700 dark:text-green-400 font-medium leading-relaxed">
                      Your number is only used for order updates and support. We never share it with third parties.
                    </p>
                  </div>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={saving}
                    className="wa-btn-submit w-full text-white py-4 rounded-xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {saving ? (
                      <>
                        <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" strokeLinecap="round"/>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                        Save & Continue
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-slate-400 font-medium pt-2">
                    This step is required to use DZD Marketing
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
