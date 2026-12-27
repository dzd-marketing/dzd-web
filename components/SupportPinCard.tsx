import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, EyeOff, KeyRound, Loader2, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { supportPinRequest, type SupportPin } from '../src/services/supportPinClient';

export default function SupportPinCard() {
  const [pairingCode, setPairingCode] = useState('');
  const [pin, setPin] = useState<SupportPin | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= Date.parse(expiresAt)) { setPin(null); setExpiresAt(null); }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  async function generate() {
    setBusy(true); setError(''); setMessage('');
    // A regeneration may invalidate the previous PIN even if the response is lost.
    setPin(null); setExpiresAt(null);
    try {
      const result = await supportPinRequest('POST', pairingCode.trim().toUpperCase());
      if (!mounted.current) return;
      if (!('pin' in result)) throw new Error('Invalid Support PIN response');
      setPin(result); setExpiresAt(result.expiresAt); setNow(Date.now()); setPairingCode('');
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'Unable to generate PIN');
    } finally { if (mounted.current) setBusy(false); }
  }
  async function revoke() {
    setBusy(true); setError(''); setMessage('');
    try {
      await supportPinRequest('DELETE');
      if (!mounted.current) return;
      setPin(null); setExpiresAt(null); setMessage('Support PIN revoked.');
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'Unable to revoke PIN');
    } finally { if (mounted.current) setBusy(false); }
  }
  async function copy() {
    if (!pin || Date.parse(pin.expiresAt) <= Date.now()) return;
    try {
      await navigator.clipboard.writeText(pin.pin);
      setMessage('PIN copied.'); setError('');
    } catch { setError('Could not copy. Please enter the PIN manually.'); }
  }
  const seconds = expiresAt ? Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000)) : 0;
  return <section className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6" aria-labelledby="support-pin-title">
    <div className="flex items-center gap-3 mb-3">
      <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-600"><ShieldCheck size={21} /></div>
      <h3 id="support-pin-title" className="text-lg font-black text-slate-900 dark:text-white">Support PIN</h3>
    </div>
    <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
      Open your local DzD AI Chat test and start pairing. Enter the code shown in your own chat here. Approve only a chat you opened yourself. The PIN works only in that chat.
    </p>
    {pin && seconds > 0 && <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-4 mb-4">
      <div className="font-mono font-bold text-2xl tracking-[0.16em] text-blue-700 dark:text-blue-300" aria-label="Support PIN">{pin.pin.match(/.{4}/g)?.join('-')}</div>
      <p className="text-xs mt-1 text-slate-600 dark:text-slate-300">Expires in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 text-sm text-blue-700 dark:text-blue-300 font-semibold"><Copy size={15} /> Copy PIN</button>
        <button type="button" onClick={() => { setPin(null); setMessage('PIN hidden. It remains valid until used, expired or revoked.'); }}
          className="inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300"><EyeOff size={15} /> Hide</button>
      </div>
    </div>}
    {!pin && seconds > 0 && <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">PIN hidden. Generate a new one to view another code.</p>}
    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2" htmlFor="support-pair-code">Chat pairing code</label>
    <input id="support-pair-code" autoComplete="off" spellCheck={false} value={pairingCode}
      onChange={e => setPairingCode(e.target.value.toUpperCase())} maxLength={14}
      placeholder="ABCDE-23456"
      className="w-full max-w-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-slate-900 dark:text-white font-mono mb-3" />
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy || !/^(?:[2-9A-HJ-NP-Z]{10}|[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5})$/.test(pairingCode.trim())} onClick={generate}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60">
        {busy ? <Loader2 size={16} className="animate-spin" /> : expiresAt ? <RefreshCw size={16} /> : <KeyRound size={16} />}
        {expiresAt ? 'Generate new PIN' : 'Approve chat & Generate PIN'}
      </button>
      <button type="button" disabled={busy} onClick={revoke}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-60">
        <Trash2 size={15} /> {expiresAt ? 'Revoke' : 'Revoke active PIN'}
      </button>
    </div>
    {message && <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1"><Check size={15} /> {message}</p>}
    {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
  </section>;
}
