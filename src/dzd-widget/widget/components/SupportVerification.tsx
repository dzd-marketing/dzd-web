import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { supportRequest } from "../support-session";

export function SupportVerification({ onVerified }: { onVerified: () => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { await supportRequest("verify", { pin: pin.trim() }); setPin(""); onVerified(); }
    catch (e) { setPin(""); setError(e instanceof Error ? e.message : "Verification failed."); }
    finally { setBusy(false); }
  }
  return <section style={{ margin: "4px 16px 12px", padding: 14, border: "1px solid #d9e5f6", borderRadius: 14, background: "#f8fbff", color: "#14233e" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700 }}><ShieldCheck size={19} color="#2563eb" /> Secure Support PIN</div>
    <p style={{ fontSize: 13, color: "#52627a", margin: "6px 0 10px" }}>Generate a one-time PIN in your dashboard under Account Settings. Enter it here only.</p>
    <a href="https://dzd-marketing.site/dashboard/account" target="_blank" rel="noopener noreferrer" style={{ color: "#0059dc", fontSize: 13 }}>Open account settings ↗</a>
    <form onSubmit={verify}>
      <label htmlFor="dzd-secure-pin" style={{ display: "block", fontSize: 13, marginTop: 10 }}>Support PIN</label>
      <input id="dzd-secure-pin" type="password" value={pin} onChange={e => setPin(e.target.value.toUpperCase())}
        autoComplete="off" spellCheck={false} maxLength={14} placeholder="XXXX-XXXX-XXXX"
        style={{ width: "100%", padding: 10, border: "1px solid #cbd5e1", borderRadius: 9, marginTop: 5 }} />
      <button type="submit" disabled={busy || !/^(?:[2-9A-HJ-NP-Z]{12}|[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4})$/.test(pin.trim())}
        style={{ background: "#2563eb", color: "white", borderRadius: 9, padding: "9px 14px", marginTop: 8, fontWeight: 600 }}> {busy ? "Verifying…" : "Verify securely"} </button>
    </form>
    {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>{error}</p>}
  </section>;
}
