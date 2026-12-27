import React, { useState } from "react";
import { Ticket, CheckCircle2 } from "lucide-react";
import { supportRequest, storeTicketEdits, clearTicketEdits } from "../support-session";

export type TicketDraftData = { requestId: string; subject: string; description: string; orderId: string };

export function TicketDraft({ draft, onSubmitted, confirmedId }: { draft: TicketDraftData; confirmedId?: string; onSubmitted?: (requestId: string, ticketId: string) => void }) {
  const key = "dzd_ticket_" + draft.requestId;
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(key) || "null") as { draft: TicketDraftData; ticketId?: string } | null; }
    catch { return null; }
  });
  const [values, setValues] = useState(saved?.draft || draft);
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(!!saved);
  const [ticketId, setTicketId] = useState(saved?.ticketId || "");
  const [error, setError] = useState("");
  function update(next: TicketDraftData) { setValues(next); storeTicketEdits(next); }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !values.subject.trim() || !values.description.trim()) return;
    setBusy(true); setError(""); setAttempted(true);
    const record = { draft: values };
    try { sessionStorage.setItem(key, JSON.stringify(record)); } catch {}
    try {
      const result = await supportRequest("ticket", values);
      if (!/^TKT-[0-9a-f-]{36}$/i.test(result.ticketId || "")) throw new Error("Ticket submission could not be confirmed.");
      setTicketId(result.ticketId);
      clearTicketEdits(draft.requestId);
      try { sessionStorage.setItem(key, JSON.stringify({ ...record, ticketId: result.ticketId })); } catch {}
      onSubmitted?.(draft.requestId, result.ticketId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ticket submission could not be confirmed.");
    } finally { setBusy(false); }
  }
  const receiptId = confirmedId || ticketId;
  React.useEffect(() => {
    if (!confirmedId) return;
    try { sessionStorage.setItem(key, JSON.stringify({ draft:values, ticketId:confirmedId })); } catch {}
    clearTicketEdits(draft.requestId);
  }, [confirmedId, key, draft.requestId]);
  if (receiptId) return <TicketReceipt ticketId={receiptId} />;
  return <form className="dzd-ticket-draft" onSubmit={submit}>
    <div className="dzd-ticket-title"><Ticket size={18} /> Review support ticket</div>
    <label>Subject<input value={values.subject} maxLength={120} disabled={attempted}
      onChange={e => update({ ...values, subject: e.target.value })} required /></label>
    <label>Order ID (optional)<input value={values.orderId} inputMode="numeric" pattern="[0-9]{1,18}" maxLength={18} disabled={attempted}
      onChange={e => update({ ...values, orderId: e.target.value })} /></label>
    <label>Message<textarea value={values.description} maxLength={2000} rows={4} disabled={attempted}
      onChange={e => update({ ...values, description: e.target.value })} required /></label>
    <button type="submit" disabled={busy}>{busy ? "Submitting…" : attempted ? "Retry submission" : "Confirm and submit"}</button>
    {error && <div role="alert" className="dzd-ticket-error">{error} <a href="https://dzd-marketing.site/dashboard/tickets" target="_blank" rel="noopener noreferrer">Open dashboard tickets ↗</a></div>}
  </form>;
}

export function TicketReceipt({ ticketId }: { ticketId: string }) {
  return <section className="dzd-ticket-draft" role="status">
    <div className="dzd-ticket-title"><CheckCircle2 size={18} /> Ticket submitted</div>
    <div className="dzd-ticket-id">{ticketId}</div>
    <a href="https://dzd-marketing.site/dashboard/tickets" target="_blank" rel="noopener noreferrer">View tickets ↗</a>
  </section>;
}
