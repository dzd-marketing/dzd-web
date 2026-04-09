import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

// ============================================================
// 🔧 CONFIG
// ============================================================
const CHAT_WORKER_URL  = 'https://chat-worker.sitewasd2026.workers.dev';
const HISTORY_API_BASE = 'https://chat-widget-api.sitewasd2026.workers.dev';

// Typing simulation configuration
const TYPING_CONFIG = {
  BASE_DELAY_MS: 25,      // Base delay between characters
  PUNCTUATION_DELAY: 180, // Extra delay after punctuation
  NEWLINE_DELAY: 120,     // Extra delay after newlines
  MIN_DELAY: 15,          // Minimum delay between characters
  MAX_DELAY: 45,          // Maximum delay between characters
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: 'initial' | 'normal';
  isStreaming?: boolean;  // New: track if message is being streamed
}

// ─── Inline SVG Icons (same as before) ─────────────────────────────────────────
const Ico = {
  chat:    () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  x:       () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  send:    () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>,
  bot:     () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M9 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4m6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>,
  smile:   () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
  link:    () => <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
  trash:   () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6m4-6v6"/><path d="M9 6V4h6v2"/></svg>,
  phone:   () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.6a16 16 0 0 0 6 6l.96-.96a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  zap:     () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
  money:   () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  package: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  api:     () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  down:    () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>,
  sparkle: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/></svg>,
  tg:      () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.69 7.96c-.12.58-.46.72-.94.45l-2.6-1.92-1.25 1.21c-.14.14-.26.26-.53.26l.19-2.72 4.94-4.46c.22-.19-.05-.3-.34-.11L7.27 14.5l-2.57-.8c-.56-.17-.57-.56.12-.83l10.04-3.87c.47-.17.88.11.78.8z"/></svg>,
  wa:      () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>,
};

// ─── Helper: Calculate dynamic typing delay based on character ─────────────────
function getTypingDelay(char: string, nextChar?: string): number {
  let delay = TYPING_CONFIG.BASE_DELAY_MS;
  
  // Add randomness for natural feel
  delay += Math.random() * (TYPING_CONFIG.MAX_DELAY - TYPING_CONFIG.MIN_DELAY);
  
  // Extra delay after punctuation
  if (/[.!?;:]/.test(char)) {
    delay += TYPING_CONFIG.PUNCTUATION_DELAY;
  }
  
  // Extra delay after comma
  if (char === ',') {
    delay += 40;
  }
  
  // Extra delay after newline
  if (char === '\n') {
    delay += TYPING_CONFIG.NEWLINE_DELAY;
  }
  
  // Faster for spaces
  if (char === ' ') {
    delay = TYPING_CONFIG.MIN_DELAY + Math.random() * 10;
  }
  
  // Even faster for common short words context
  if (char === ' ' && nextChar && /[a-z]/i.test(nextChar)) {
    delay = TYPING_CONFIG.MIN_DELAY;
  }
  
  return Math.min(Math.max(delay, TYPING_CONFIG.MIN_DELAY), TYPING_CONFIG.MAX_DELAY + 150);
}

// ─── Streaming with Typing Simulation ──────────────────────────────────────────
async function sendStreamingMessage(
  message: string,
  history: { role: string; content: string }[],
  onToken: (token: string) => Promise<void>,
  onComplete: () => void,
  onError: (error: string) => void
) {
  try {
    const response = await fetch(`${CHAT_WORKER_URL}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        message: message.trim(), 
        history: history.slice(-10),
        simulate: true,  // Enable simulated typing on backend
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    
    if (!reader) {
      throw new Error('No response body');
    }

    let buffer = '';
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        
        const data = trimmed.slice(6);
        if (data === '[DONE]') continue;
        
        try {
          const parsed = JSON.parse(data);
          
          if (parsed.type === 'token') {
            const token = parsed.content;
            fullResponse += token;
            await onToken(token);
          } else if (parsed.type === 'error') {
            onError(parsed.error);
            return;
          } else if (parsed.type === 'search') {
            // Optional: Handle search results metadata
            console.log('Search results:', parsed.data);
          }
        } catch (e) {
          // Ignore parse errors for incomplete JSON
        }
      }
    }
    
    onComplete();
    return fullResponse;
    
  } catch (error) {
    console.error('Streaming error:', error);
    onError(error instanceof Error ? error.message : 'Unknown error');
    throw error;
  }
}

// ─── Typing Simulator for Message Display ──────────────────────────────────────
async function simulateTyping(
  fullText: string,
  onUpdate: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  let currentText = '';
  const characters = [...fullText]; // Handle Unicode correctly
  
  for (let i = 0; i < characters.length; i++) {
    if (signal?.aborted) {
      // If aborted, show full text immediately
      onUpdate(fullText);
      return;
    }
    
    currentText += characters[i];
    onUpdate(currentText);
    
    const nextChar = characters[i + 1];
    const delay = getTypingDelay(characters[i], nextChar);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

// ─── Table → Card Transformer (same as before) ─────────────────────────────────
function TableToCards({ raw }: { raw: string }) {
  const lines = raw.trim().split('\n').filter(l => l.trim() && !/^\|[-\s|]+\|$/.test(l.trim()));
  if (lines.length < 2) return <span style={{ fontSize: 13, color: '#555' }}>{raw}</span>;

  const parseRow = (line: string) =>
    line.split('|').map(c => c.trim()).filter(Boolean);

  const headers = parseRow(lines[0]);
  const rows    = lines.slice(1).map(parseRow);

  if (rows.length === 0) return null;

  if (headers.length <= 2 || rows.length === 1) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
        {rows.map((row, ri) => (
          <div key={ri} style={{
            background: '#f6f8ff', border: '1px solid #e2e6f5',
            borderRadius: 11, overflow: 'hidden',
          }}>
            {headers.map((h, hi) => row[hi] !== undefined && (
              <div key={hi} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                padding: '6px 12px', borderBottom: hi < headers.length - 1 ? '1px solid #edf0fa' : 'none',
                gap: 10,
              }}>
                <span style={{ fontSize: 11, color: '#8891a8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>{h}</span>
                <span style={{ fontSize: 12.5, color: '#1e2235', fontWeight: 500, textAlign: 'right', wordBreak: 'break-word' }}>{row[hi]}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
      {rows.map((row, ri) => (
        <div key={ri} style={{
          background: '#f6f8ff', border: '1px solid #e2e6f5',
          borderRadius: 12, overflow: 'hidden',
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #1a73e8, #7c3aed)',
            padding: '5px 12px',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ color: '#fff', fontSize: 11, fontWeight: 700 }}>#{ri + 1}</span>
            {row[0] && <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: 11.5, fontWeight: 600 }}>{row[0]}</span>}
          </div>
          {headers.slice(1).map((h, hi) => row[hi + 1] !== undefined && (
            <div key={hi} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
              padding: '6px 12px', borderBottom: hi < headers.length - 2 ? '1px solid #edf0fa' : 'none',
              gap: 8,
            }}>
              <span style={{ fontSize: 11, color: '#8891a8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0, maxWidth: '44%' }}>{h}</span>
              <span style={{ fontSize: 12.5, color: '#1e2235', fontWeight: 500, textAlign: 'right', wordBreak: 'break-word' }}>{row[hi + 1]}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Smart Bubble Content (same as before) ─────────────────────────────────────
function BubbleContent({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) {
    return <span style={{ whiteSpace: 'pre-wrap' }}>{content}</span>;
  }
  const TABLE_RE = /((?:\|[^\n]+\|\n)+(?:\|[-:\s|]+\|\n?)(?:\|[^\n]+\|\n?)*)/g;
  const parts: React.ReactNode[] = [];
  let last = 0, match: RegExpExecArray | null;
  TABLE_RE.lastIndex = 0;
  while ((match = TABLE_RE.exec(content)) !== null) {
    if (match.index > last) {
      parts.push(
        <ReactMarkdown key={`t${last}`} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}
          components={{
            p: ({ children }) => <p style={{ margin: '0 0 5px', lineHeight: 1.55 }}>{children}</p>,
            a: (props: any) => <a target="_blank" rel="noopener noreferrer" style={{ color: '#1a73e8', textDecoration: 'underline', textUnderlineOffset: 2, display: 'inline-flex', alignItems: 'center', gap: 2 }} {...props}>{props.children}<Ico.link /></a>,
            ul: ({ children }) => <ul style={{ paddingLeft: '1.3em', margin: '4px 0' }}>{children}</ul>,
            ol: ({ children }) => <ol style={{ paddingLeft: '1.3em', margin: '4px 0' }}>{children}</ol>,
            li: ({ children }) => <li style={{ margin: '2px 0' }}>{children}</li>,
            strong: ({ children }) => <strong style={{ fontWeight: 700, color: '#1a2040' }}>{children}</strong>,
          }}
        >{content.slice(last, match.index)}</ReactMarkdown>
      );
    }
    parts.push(<TableToCards key={`tbl${match.index}`} raw={match[0]} />);
    last = match.index + match[0].length;
  }
  if (last < content.length) {
    parts.push(
      <ReactMarkdown key={`t${last}`} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}
        components={{
          p: ({ children }) => <p style={{ margin: '0 0 5px', lineHeight: 1.55 }}>{children}</p>,
          a: (props: any) => <a target="_blank" rel="noopener noreferrer" style={{ color: '#1a73e8', textDecoration: 'underline', textUnderlineOffset: 2, display: 'inline-flex', alignItems: 'center', gap: 2 }} {...props}>{props.children}<Ico.link /></a>,
          ul: ({ children }) => <ul style={{ paddingLeft: '1.3em', margin: '4px 0' }}>{children}</ul>,
          ol: ({ children }) => <ol style={{ paddingLeft: '1.3em', margin: '4px 0' }}>{children}</ol>,
          li: ({ children }) => <li style={{ margin: '2px 0' }}>{children}</li>,
          strong: ({ children }) => <strong style={{ fontWeight: 700, color: '#1a2040' }}>{children}</strong>,
          table: ({ children }) => <div style={{ fontSize: 13 }}>{children}</div>,
        }}
      >{content.slice(last)}</ReactMarkdown>
    );
  }
  return <>{parts}</>;
}

// ─── Quick Actions Panel (same as before) ──────────────────────────────────────
function QuickActionsPanel({ onAction, onClose }: { onAction: (t: string) => void; onClose: () => void }) {
  const actions = [
    { icon: <Ico.money />,   label: 'Deposit',          color: '#1a73e8', bg: '#e8f0fe', prompt: 'How do I deposit funds?' },
    { icon: <Ico.package />, label: 'Place Order',       color: '#16a34a', bg: '#dcfce7', prompt: 'How do I place an order?' },
    { icon: <Ico.api />,     label: 'API Access',        color: '#7c3aed', bg: '#ede9fe', prompt: 'How do I access the API?' },
    { icon: <Ico.zap />,     label: 'Instagram',         color: '#e1306c', bg: '#fce7f3', prompt: 'Tell me about Instagram services' },
    { icon: <Ico.zap />,     label: 'YouTube',           color: '#ff0000', bg: '#fee2e2', prompt: 'Tell me about YouTube Views' },
    { icon: <Ico.zap />,     label: 'TikTok',            color: '#010101', bg: '#f1f5f9', prompt: 'What TikTok services do you offer?' },
  ];
  return (
    <div style={{
      position: 'absolute', bottom: 68, left: 0, right: 0,
      background: '#fff', borderTop: '1px solid #eef0f8',
      padding: '14px 13px', zIndex: 10,
      boxShadow: '0 -6px 24px rgba(0,0,0,0.08)',
      animation: 'qaUp 0.22s ease',
      pointerEvents: 'auto',
    }}>
      <style>{`@keyframes qaUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Quick Actions</span>
        <button onClick={onClose} style={{ background: '#f3f5fb', border: 'none', borderRadius: 7, width: 26, height: 26, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b93a8' }}><Ico.x /></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, marginBottom: 14 }}>
        {actions.map((a, i) => (
          <button key={i} onClick={() => { onAction(a.prompt); onClose(); }} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
            background: '#f8f9ff', border: '1px solid #e8eaf4', borderRadius: 12,
            padding: '10px 6px', cursor: 'pointer', transition: 'all 0.15s',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#eef1ff'; (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f8f9ff'; (e.currentTarget as HTMLButtonElement).style.transform = 'none'; }}
          >
            <span style={{ width: 32, height: 32, borderRadius: 9, background: a.bg, color: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{a.icon}</span>
            <span style={{ fontSize: 10.5, fontWeight: 600, color: '#3a4260', textAlign: 'center', lineHeight: 1.3 }}>{a.label}</span>
          </button>
        ))}
      </div>
      <div style={{ borderTop: '1px solid #eef0f8', paddingTop: 12 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Contact Admin</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <a href="https://t.me/DzDSupport" target="_blank" rel="noopener noreferrer" style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#e8f4fd', color: '#0088cc', border: '1px solid #bee3f8',
            borderRadius: 10, padding: '8px 12px', fontSize: 12.5, fontWeight: 600, textDecoration: 'none',
          }}>
            <Ico.tg /> Telegram Support
          </a>
          <a href="https://wa.me/213XXXXXXXXX" target="_blank" rel="noopener noreferrer" style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#e8fdf1', color: '#25d366', border: '1px solid #b7f0d0',
            borderRadius: 10, padding: '8px 12px', fontSize: 12.5, fontWeight: 600, textDecoration: 'none',
          }}>
            <Ico.wa /> WhatsApp Support
          </a>
        </div>
      </div>
    </div>
  );
}

// ─── Main Widget ──────────────────────────────────────────────
export default function AIChatWidget() {
  const [isOpen, setIsOpen]           = useState(false);
  const [messages, setMessages]       = useState<Message[]>([]);
  const [inputValue, setInputValue]   = useState('');
  const [showEmojis, setShowEmojis]   = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [isTyping, setIsTyping]       = useState(false);
  const [isStreaming, setIsStreaming] = useState(false); // New: track streaming state
  const [unreadCount, setUnreadCount] = useState(1);
  const [aiHistory, setAiHistory]     = useState<{ role: string; content: string }[]>([]);

  const chatMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef    = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const emojis = ['😊', '👋', '👍', '❤️', '🔥', '🙏', '😮', '😢'];

  const [userId] = useState(() => {
    const email = localStorage.getItem('user_email');
    if (email) return email;
    const saved = localStorage.getItem('dzd_user_id');
    if (saved) return saved;
    const id = 'user_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('dzd_user_id', id);
    return id;
  });

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch(`${HISTORY_API_BASE}/api/history?user_id=${userId}`);
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const mapped: Message[] = data.map((m: any) => ({
            role: m.role === 'admin' ? 'assistant' : m.role,
            content: m.content,
          }));
          setMessages(mapped);
          setAiHistory(mapped.map(m => ({ role: m.role, content: m.content })));
          setUnreadCount(0);
        } else { setWelcome(); }
      } catch { setWelcome(); }
    })();
  }, [userId]);

  function setWelcome() {
    setMessages([{
      role: 'assistant',
      content: "👋 Hello! I'm your **DzD SMM Panel AI Assistant**.\n\nI can help you with:\n- 📦 Service info (likes, followers, views...)\n- 💳 How to deposit funds\n- 🛒 How to place orders\n- 🔧 API access & reseller info\n\nWhat can I help you with today?",
      type: 'initial',
    }]);
  }

  function clearChat() { setWelcome(); setAiHistory([]); }

  useEffect(() => { if (isOpen) setUnreadCount(0); }, [isOpen]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [messages, isTyping, isStreaming]);

  // Updated sendMessage with streaming + typing simulation
  const sendMessage = async (content: string) => {
    if (!content.trim() || isTyping || isStreaming) return;
    
    const userMessage = content.trim();
    const newHistory = [...aiHistory, { role: 'user', content: userMessage }];
    
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setAiHistory(newHistory);
    setInputValue('');
    setShowEmojis(false);
    setShowActions(false);
    setIsTyping(true);
    
    if (chatInputRef.current) chatInputRef.current.style.height = 'auto';

    // Save user message to history
    fetch(`${HISTORY_API_BASE}/api/send`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, role: 'user', content: userMessage }),
    }).catch(() => {});

    // Create placeholder for streaming assistant message
    const assistantMessageId = Date.now();
    let streamingContent = '';
    let isStreamingActive = true;
    
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: '', 
      isStreaming: true 
    }]);
    setIsTyping(false);
    setIsStreaming(true);

    // Create abort controller for potential cancellation
    abortControllerRef.current = new AbortController();

    try {
      await sendStreamingMessage(
        userMessage,
        newHistory,
        async (token) => {
          // Update streaming content as tokens arrive
          streamingContent += token;
          setMessages(prev => prev.map((msg, idx) => {
            if (idx === prev.length - 1 && msg.role === 'assistant') {
              return { ...msg, content: streamingContent, isStreaming: true };
            }
            return msg;
          }));
        },
        () => {
          // On complete - mark streaming as done
          isStreamingActive = false;
          setIsStreaming(false);
          setMessages(prev => prev.map((msg, idx) => {
            if (idx === prev.length - 1 && msg.role === 'assistant') {
              return { ...msg, isStreaming: false };
            }
            return msg;
          }));
          // Save final response to history
          fetch(`${HISTORY_API_BASE}/api/send`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, role: 'assistant', content: streamingContent }),
          }).catch(() => {});
          // Update AI history
          setAiHistory(prev => [...prev, { role: 'assistant', content: streamingContent }]);
        },
        (error) => {
          console.error('Streaming error:', error);
          setIsStreaming(false);
          setMessages(prev => prev.map((msg, idx) => {
            if (idx === prev.length - 1 && msg.role === 'assistant') {
              return { 
                ...msg, 
                content: msg.content || "⚠️ Sorry, I'm having trouble connecting right now. Please try again or contact our support team.",
                isStreaming: false 
              };
            }
            return msg;
          }));
        }
      );
    } catch (error) {
      console.error('Send message error:', error);
      setIsStreaming(false);
      setMessages(prev => prev.map((msg, idx) => {
        if (idx === prev.length - 1 && msg.role === 'assistant') {
          return { 
            ...msg, 
            content: "⚠️ Sorry, I'm having trouble connecting right now. Please try again.",
            isStreaming: false 
          };
        }
        return msg;
      }));
    }
  };

  const quickReplies = ["Deposit funds 💳", "Instagram Likes 📸", "API access 🔧", "Place an order 🛒"];

  const S = {
    host: {
      position: 'fixed' as const, 
      right: 20, 
      bottom: 20, 
      zIndex: 9999,
      display: 'flex', 
      flexDirection: 'column' as const, 
      alignItems: 'flex-end',
      fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      pointerEvents: 'none' as const,
    },
    win: (open: boolean) => ({
      marginBottom: 12, 
      width: 372,
      height: 590, 
      maxHeight: 'calc(100vh - 110px)',
      background: '#fff', 
      borderRadius: 22,
      boxShadow: '0 12px 50px rgba(20,40,120,0.17), 0 2px 8px rgba(0,0,0,0.07)',
      display: 'flex', 
      flexDirection: 'column' as const, 
      overflow: 'hidden',
      transformOrigin: 'bottom right',
      transition: 'transform 0.32s cubic-bezier(0.34,1.4,0.64,1), opacity 0.22s ease',
      transform: open ? 'scale(1) translateY(0)' : 'scale(0.82) translateY(16px)',
      opacity: open ? 1 : 0,
      pointerEvents: (open ? 'auto' : 'none') as any,
      border: '1px solid rgba(0,0,0,0.06)',
      position: 'relative' as const,
    }),
  };

  return (
    <div style={S.host} className="dzd-host-mobile">
      <style>{`
        @keyframes mIn { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:translateY(0)} }
        @keyframes tb  { 0%,60%,100%{transform:translateY(0);opacity:.5} 30%{transform:translateY(-5px);opacity:1} }
        @keyframes bpop{ from{transform:scale(0)} to{transform:scale(1)} }
        @keyframes cursorBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        
        .drow { display:flex; flex-direction:column; animation:mIn .2s ease forwards; }
        .drow.u { align-items:flex-end; }
        .drow.a { align-items:flex-start; }
        .ddot { width:7px;height:7px;border-radius:50%;animation:tb 1.2s ease infinite; }
        .ddot:nth-child(1){background:#1a73e8;animation-delay:0s}
        .ddot:nth-child(2){background:#7c63f5;animation-delay:.18s}
        .ddot:nth-child(3){background:#7c3aed;animation-delay:.36s}
        .dqr:hover { background:#3a5af5!important; color:#fff!important; border-color:#3a5af5!important; transform:translateY(-1px); box-shadow:0 4px 12px rgba(58,90,245,.25); }
        .dsend:hover:not(:disabled){ transform:scale(1.07); }
        .dsend:active:not(:disabled){ transform:scale(.93); }
        .dhbtn:hover{ background:rgba(255,255,255,.28)!important; }
        .dhbtn.dd:hover{ background:rgba(255,80,80,.35)!important; }
        .dtog:hover{ transform:scale(1.08); box-shadow:0 8px 30px rgba(58,90,245,.52)!important; }
        .dico-spin { transition:transform .28s cubic-bezier(.34,1.2,.64,1); }
        .dtog.open .dico-spin { transform:rotate(90deg); }
        
        /* Typing cursor for streaming messages */
        .streaming-cursor::after {
          content: '▊';
          animation: cursorBlink 1s step-end infinite;
          margin-left: 2px;
          color: #1a73e8;
          font-weight: 400;
        }
        
        /* ✨ MOBILE OPTIMIZATIONS */
        @media(max-width:430px){
          .dzd-host-mobile {
            left:0!important;
            right:0!important;
            bottom:0!important;
            align-items:center!important;
            justify-content:center!important;
          }
          .dzd-winr { 
            width:100vw!important; 
            height:100vh!important; 
            max-height:100vh!important;
            border-radius:0!important;
            margin-bottom:0!important;
            margin-right:0!important;
            position:fixed!important;
            top:0!important;
            left:0!important;
            right:0!important;
            bottom:0!important;
            display:flex!important;
            flex-direction:column!important;
          }
          .dtog-mobile {
            width:56px!important;
            height:56px!important;
            border-radius:16px!important;
            position:fixed!important;
            bottom:20px!important;
            right:20px!important;
            z-index:10000!important;
          }
          .dzd-header-mobile {
            padding:12px 12px 8px!important;
          }
          .dzd-header-btn-mobile {
            width:28px!important;
            height:28px!important;
          }
          
          .dzd-winr > div:last-child {
            margin-top: auto !important;
            position: sticky !important;
            bottom: 0 !important;
            background: white !important;
            z-index: 20 !important;
            padding-bottom: env(safe-area-inset-bottom, 20px) !important;
          }
          
          .dzd-winr [style*="overflowY"] {
            flex: 1 !important;
            overflow-y: auto !important;
            -webkit-overflow-scrolling: touch !important;
          }
          
          .dsend {
            position: relative !important;
            z-index: 30 !important;
          }
          
          textarea {
            font-size: 16px !important;
          }
        }
        
        @media(max-width:430px){
          body.chat-open {
            overflow:hidden!important;
            position:fixed!important;
            width:100%!important;
          }
        }
        @media(max-width:430px){
          .dtog-mobile.open {
            display: none !important;
          }
        }
      `}</style>

      {/* Window */}
      <div style={S.win(isOpen)} className="dzd-winr">

        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #1565c0 0%, #1a73e8 50%, #7c3aed 100%)',
          flexShrink: 0, position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position:'absolute', top:-35, right:-25, width:120, height:120, background:'rgba(255,255,255,0.07)', borderRadius:'50%' }} />
          <div style={{ position:'absolute', bottom:-25, left:15, width:90, height:90, background:'rgba(255,255,255,0.05)', borderRadius:'50%' }} />

          <div className="dzd-header-mobile" style={{ display:'flex', alignItems:'center', padding:'15px 15px 11px', position:'relative', zIndex:1 }}>
            <div style={{
              width:44, height:44, borderRadius:13,
              background:'rgba(255,255,255,0.18)',
              display:'flex', alignItems:'center', justifyContent:'center',
              flexShrink:0, color:'white', position:'relative',
              border:'1.5px solid rgba(255,255,255,0.28)',
            }}>
              <Ico.bot />
              <span style={{
                position:'absolute', bottom:-2, right:-2,
                width:11, height:11, background:'#2ecc71', borderRadius:'50%',
                boxShadow:'0 0 0 2px rgba(255,255,255,0.9)',
              }} />
            </div>
            <div style={{ marginLeft:11, flex:1 }}>
              <div style={{ color:'#fff', fontSize:15, fontWeight:700, letterSpacing:'0.01em' }}>DzD AI Support</div>
              <div style={{ color:'rgba(255,255,255,0.78)', fontSize:11, marginTop:2, display:'flex', alignItems:'center', gap:5 }}>
                <span style={{ width:5, height:5, borderRadius:'50%', background:'#2ecc71', flexShrink:0 }} />
                {isStreaming ? 'Typing...' : 'Online · Multilingual · 24/7'}
              </div>
            </div>
            <div style={{ display:'flex', gap:6 }}>
              {[
                { icon: <Ico.zap />, title: 'Quick actions', cls:'dhbtn', onClick: () => setShowActions(s => !s) },
                { icon: <Ico.trash />, title: 'Clear chat', cls:'dhbtn dd', onClick: clearChat },
                { icon: <Ico.down />, title: 'Close', cls:'dhbtn', onClick: () => setIsOpen(false) },
              ].map((b, i) => (
                <button key={i} title={b.title} onClick={b.onClick} className={`${b.cls} dzd-header-btn-mobile`} style={{
                  background:'rgba(255,255,255,0.14)', border:'1.5px solid rgba(255,255,255,0.22)',
                  borderRadius:9, width:32, height:32, cursor:'pointer',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  color:'white', transition:'background .15s', flexShrink:0,
                }}>{b.icon}</button>
              ))}
            </div>
          </div>

          <div style={{
            background:'rgba(0,0,0,0.1)', padding:'7px 16px',
            display:'flex', alignItems:'center', gap:6,
            position:'relative', zIndex:1, borderTop:'1px solid rgba(255,255,255,0.1)',
          }}>
            <span style={{ color:'#fbbf24', display:'flex' }}><Ico.sparkle /></span>
            <span style={{ color:'rgba(255,255,255,0.88)', fontSize:11.5 }}>AI-powered · Typing simulation · Instant answers</span>
          </div>
        </div>

        {/* Messages */}
        <div ref={chatMessagesRef} style={{
          flex:1, overflowY:'auto', padding:'16px 13px',
          display:'flex', flexDirection:'column', gap:10,
          background:'#f5f7fb', minHeight:0,
          WebkitOverflowScrolling: 'touch',
        }}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`drow ${msg.role === 'user' ? 'u' : 'a'}`}>
              {msg.role === 'assistant' && (
                <div style={{ display:'flex', alignItems:'center', gap:5, marginBottom:4 }}>
                  <div style={{
                    width:18, height:18, borderRadius:6,
                    background:'linear-gradient(135deg,#1a73e8,#7c3aed)',
                    display:'flex', alignItems:'center', justifyContent:'center', color:'#fff',
                  }}><Ico.bot /></div>
                  <span style={{ fontSize:10.5, color:'#8b93a8', fontWeight:700, letterSpacing:'0.04em', textTransform:'uppercase' as const }}>
                    AI Assistant {msg.isStreaming && '· Typing'}
                  </span>
                </div>
              )}

              <div style={{
                maxWidth: msg.role === 'assistant' ? '92%' : '84%',
                padding:'10px 13px', borderRadius:18, fontSize:13.5,
                lineHeight:1.55, wordBreak:'break-word' as const,
                ...(msg.role === 'user' ? {
                  background:'linear-gradient(135deg,#1a73e8,#5c6bf5)',
                  color:'#fff', borderBottomRightRadius:5,
                } : {
                  background:'#fff', color:'#1e2235',
                  borderTopLeftRadius:5,
                  border:'1px solid #e4e8f5',
                  boxShadow:'0 1px 6px rgba(0,0,0,0.06)',
                }),
              }}>
                <div className={msg.isStreaming && msg.content ? 'streaming-cursor' : ''}>
                  <BubbleContent content={msg.content || (msg.isStreaming ? ' ' : '')} isUser={msg.role === 'user'} />
                </div>
              </div>

              {msg.type === 'initial' && idx === 0 && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginTop:8, width:'92%' }}>
                  {quickReplies.map(btn => (
                    <button key={btn} className="dqr" onClick={() => sendMessage(btn)} style={{
                      background:'#fff', border:'1.5px solid #dde2f5', borderRadius:11,
                      padding:'8px 10px', fontSize:12, fontWeight:500, color:'#3a5af5',
                      cursor:'pointer', textAlign:'left', lineHeight:1.35, transition:'all .15s ease',
                    }}>{btn}</button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator (when waiting for first token) */}
          {isTyping && !isStreaming && (
            <div className="drow a">
              <div style={{ display:'flex', alignItems:'center', gap:5, marginBottom:4 }}>
                <div style={{ width:18, height:18, borderRadius:6, background:'linear-gradient(135deg,#1a73e8,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff' }}><Ico.bot /></div>
                <span style={{ fontSize:10.5, color:'#8b93a8', fontWeight:700, letterSpacing:'0.04em', textTransform:'uppercase' as const }}>Thinking…</span>
              </div>
              <div style={{ background:'#fff', border:'1px solid #e4e8f5', borderRadius:18, borderTopLeftRadius:5, padding:'12px 16px', display:'flex', gap:5, alignItems:'center', boxShadow:'0 1px 6px rgba(0,0,0,0.06)' }}>
                <div className="ddot"/><div className="ddot"/><div className="ddot"/>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions Overlay */}
        {showActions && (
          <QuickActionsPanel onAction={sendMessage} onClose={() => setShowActions(false)} />
        )}

        {/* Footer */}
        <div style={{ 
          padding:'10px 12px 13px', 
          background:'#fff', 
          borderTop:'1px solid #eef0f8', 
          flexShrink:0,
          position: 'relative',
          zIndex: 20,
        }}>
          <div style={{
            display:'flex', alignItems:'flex-end', gap:7,
            background:'#f3f5fb', borderRadius:14, padding:'8px 10px',
            position:'relative',
          }}>
            <button className="dico" onClick={() => setShowEmojis(e => !e)} style={{
              background:'none', border:'none', cursor:'pointer',
              color:'#8b93a8', display:'flex', alignItems:'center', flexShrink:0, padding:2,
            }}><Ico.smile /></button>

            {showEmojis && (
              <div style={{
                position:'absolute', bottom:'100%', left:0, marginBottom:6,
                background:'#fff', border:'1px solid #e4e8f5', borderRadius:13,
                padding:9, display:'flex', gap:5, boxShadow:'0 4px 20px rgba(0,0,0,.1)', zIndex:20,
                pointerEvents:'auto',
              }}>
                {emojis.map(e => (
                  <span key={e} style={{ fontSize:19, cursor:'pointer', lineHeight:1, padding:2, transition:'transform .12s' }}
                    onClick={() => { setInputValue(v => v + e); setShowEmojis(false); }}
                    onMouseEnter={ev => (ev.currentTarget as HTMLSpanElement).style.transform='scale(1.3)'}
                    onMouseLeave={ev => (ev.currentTarget as HTMLSpanElement).style.transform='none'}
                  >{e}</span>
                ))}
              </div>
            )}

            <textarea ref={chatInputRef} value={inputValue} rows={1}
              placeholder="Ask anything in any language…" disabled={isTyping || isStreaming}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputValue); } }}
              onInput={e => { const t = e.target as HTMLTextAreaElement; t.style.height='auto'; t.style.height=Math.min(t.scrollHeight,88)+'px'; }}
              style={{
                flex:1, background:'transparent', border:'none', outline:'none',
                resize:'none', fontSize:13.5, lineHeight:1.5, color:'#1e2235',
                fontFamily:'inherit', minHeight:22, maxHeight:88, overflowY:'auto', padding:0,
              }}
            />

            <button className="dsend" onClick={() => sendMessage(inputValue)} disabled={!inputValue.trim() || isTyping || isStreaming} style={{
              width:34, height:34, borderRadius:10,
              background:'linear-gradient(135deg,#1a73e8,#6c47ff)',
              border:'none', cursor:'pointer',
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'#fff', flexShrink:0, alignSelf:'flex-end',
              transition:'transform .12s, opacity .15s',
              position: 'relative',
              zIndex: 30,
              opacity: (!inputValue.trim() || isTyping || isStreaming) ? 0.5 : 1,
            }}>
              <Ico.send />
            </button>
          </div>
          <div style={{ textAlign:'center', fontSize:10, color:'#b0b7cc', marginTop:7, letterSpacing:'0.02em' }}>
            🤖 Powered by DzD SMM Panel · AI responds with typing effect
          </div>
        </div>
      </div>

      {/* Toggle Button */}
      <button className={`dtog dtog-mobile ${isOpen ? 'open' : ''}`} onClick={() => {
        setIsOpen(o => !o);
        if (typeof window !== 'undefined') {
          if (!isOpen) {
            document.body.classList.add('chat-open');
          } else {
            document.body.classList.remove('chat-open');
          }
        }
      }} style={{
        width:58, height:58, borderRadius:17,
        background: isOpen ? '#2d3561' : 'linear-gradient(135deg,#1565c0,#1a73e8 50%,#7c3aed)',
        border:'none', cursor:'pointer',
        display:'flex', alignItems:'center', justifyContent:'center',
        color:'#fff', position:'relative',
        boxShadow: isOpen ? '0 4px 16px rgba(0,0,0,.2)' : '0 5px 24px rgba(58,90,245,.44)',
        transition:'transform .25s cubic-bezier(.34,1.4,.64,1), box-shadow .2s',
        pointerEvents:'auto',
      }}>
        {unreadCount > 0 && !isOpen && (
          <span style={{
            position:'absolute', top:-5, right:-5, width:20, height:20,
            background:'#ff4757', color:'#fff', fontSize:10, fontWeight:800,
            borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
            border:'2px solid #fff', animation:'bpop .3s cubic-bezier(.34,1.4,.64,1)',
          }}>{unreadCount}</span>
        )}
        <span className="dico-spin">{isOpen ? <Ico.x /> : <Ico.chat />}</span>
      </button>
    </div>
  );
}
