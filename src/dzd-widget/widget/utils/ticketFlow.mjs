// Only an explicit request for a new ticket can start another draft.
// Confirmation happens through the ticket card.
export function isNewTicketRequest(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim().replace(/[’]/g, "'");
  if (!text || /^(?:how|where|why|when|what|can i (?:see|view|check)|could i (?:see|view|check))\b/i.test(text) ||
      /\b(?:don't|do not|no need to|stop|already|previously)\b[^.!?\n]{0,45}\b(?:open|create|submit|file|raise|send|start|ticket)\b/i.test(text)) return false;
  return /\b(?:open|create|submit|file|raise|send|start|lodge)\s+(?:(?:me|us)\s+)?(?:(?:a|an|another|new)\s+){0,2}(?:support\s+)?ticket\b(?!\s*#?\d)/i.test(text) ||
    /\b(?:need|want|would like|i'd like)\s+(?:a|an|another|new)\s+(?:new\s+|support\s+)?(?:support\s+)?ticket\b/i.test(text);
}

export function isSeparateTicketRequest(text, completed = {}) {
  if (!isNewTicketRequest(text)) return false;
  if (/\b(?:new|another|separate|different)\s+(?:support\s+)?ticket\b/i.test(text)) return true;
  const id = /\b(?:order\s*#?\s*|#)(\d{1,18})\b/i.exec(text)?.[1];
  return !!(id && completed.orderId && id !== completed.orderId);
}

export function isRepeatedTicketPrompt(text) {
  return /\b(?:here is|here's)\s+(?:the|your|a)\s+(?:support\s+)?ticket\s*:|\b(?:shall|should|can|may)\s+I\s+(?:submit|prepare|create|open|draft)\b[^?\n]{0,55}\bticket\b|\b(?:would you like|do you want)\s+(?:me to|to)\s+(?:submit|prepare|create|open|draft)\b[^?\n]{0,55}\bticket\b/i.test(text || '');
}

export function readTicketReceipt(requestId, storage) {
  if (!requestId || !storage) return '';
  try {
    const record = JSON.parse(storage.getItem('dzd_ticket_' + requestId) || 'null');
    return /^TKT-[0-9a-f-]{36}$/i.test(record?.ticketId || '') ? record.ticketId : '';
  } catch { return ''; }
}

export function isSimpleAcknowledgement(value) {
  if (typeof value !== 'string') return false;
  return /^(?:(?:perfect|great|okay|ok|awesome|nice|alright|cool|wonderful)[\s,!.-]*)?(?:thanks(?: a lot)?|thank you(?: so much)?|cheers)(?:\s+(?:bro|so much|again))?[\s!.,😊🙏]*$/iu.test(value.trim());
}
