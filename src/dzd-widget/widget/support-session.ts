const TAB_KEY = "dzd_support_tab_v2";
const CHAT_KEY = "dzd_support_messages_v2";
export function tabKey() {
  let key = sessionStorage.getItem(TAB_KEY);
  if (!key || !/^[a-f0-9]{64}$/.test(key)) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    key = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem(TAB_KEY, key);
  }
  return key;
}
export async function supportRequest(path: string, body?: object) {
  const r = await fetch("/api/support/" + path, {
    method: body ? "POST" : "GET", cache: "no-store",
    headers: { "X-DzD-Tab": tabKey(), ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Support is temporarily unavailable.");
  return data;
}
export function loadMessages() {
  try {
    const data = JSON.parse(sessionStorage.getItem(CHAT_KEY) || "[]");
    return Array.isArray(data) ? data.slice(-60) : [];
  } catch { return []; }
}
export function storeMessages(messages: any[]) {
  try {
    const safe = messages.slice(-60).map(m => ({ id: m.id, role: m.role, parts: m.parts.filter((p: any) =>
      p.type === "text" || (p.type?.startsWith("tool-") && p.state === "output-available")) }));
    const json = JSON.stringify(safe);
    if (json.length <= 750000) sessionStorage.setItem(CHAT_KEY, json);
  } catch {}
}

export const TICKET_EDITS_KEY = "dzd_ticket_edits_v1";
export function readTicketEdits() {
  try { return JSON.parse(sessionStorage.getItem(TICKET_EDITS_KEY) || "null"); } catch { return null; }
}
export function storeTicketEdits(draft: object) {
  try { sessionStorage.setItem(TICKET_EDITS_KEY, JSON.stringify(draft)); } catch {}
}
export function clearTicketEdits(requestId: string) {
  try { if (readTicketEdits()?.requestId === requestId) sessionStorage.removeItem(TICKET_EDITS_KEY); } catch {}
}

const CONVERSATION_KEY = "dzd_support_conversation_v1";
export function conversationId() {
  let id = sessionStorage.getItem(CONVERSATION_KEY);
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem(CONVERSATION_KEY, id); }
  return id;
}
export function resetConversationId() {
  try { sessionStorage.removeItem(CONVERSATION_KEY); sessionStorage.removeItem(TICKET_EDITS_KEY); } catch {}
}

// Revoke the server session before removing this tab's local copy.
export function clearSupportSession() {
  try {
    const tab = sessionStorage.getItem(TAB_KEY);
    if (tab && /^[a-f0-9]{64}$/.test(tab)) {
      void fetch('/api/support/disconnect', { method:'POST', keepalive:true,
        headers:{'Content-Type':'application/json','X-DzD-Tab':tab}, body:'{}' }).catch(() => {});
    }
    for (const key of [TAB_KEY, CHAT_KEY, TICKET_EDITS_KEY, CONVERSATION_KEY]) sessionStorage.removeItem(key);
    window.dispatchEvent(new Event('dzd-support-cleared'));
  } catch {}
}
