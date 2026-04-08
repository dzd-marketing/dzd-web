import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

// ============================================================
// 🔧 CONFIG — Change these
// ============================================================
const CHAT_WORKER_URL  = 'https://chat-worker.sitewasd2026.workers.dev';
const HISTORY_API_BASE = 'https://chat-widget-api.sitewasd2026.workers.dev';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: 'initial' | 'normal';
}

// ─── Icon Components (no external deps) ──────────────────────
const IconChat = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const IconX = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IconSend = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
  </svg>
);
const IconBot = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M9 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4m6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
  </svg>
);
const IconSmile = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>
  </svg>
);
const IconLink = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

export default function AIChatWidget() {
  const [isOpen, setIsOpen]           = useState(false);
  const [messages, setMessages]       = useState<Message[]>([]);
  const [inputValue, setInputValue]   = useState('');
  const [showEmojis, setShowEmojis]   = useState(false);
  const [isTyping, setIsTyping]       = useState(false);
  const [unreadCount, setUnreadCount] = useState(1);
  const [aiHistory, setAiHistory]     = useState<{ role: string; content: string }[]>([]);

  const chatMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef    = useRef<HTMLTextAreaElement>(null);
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
        } else {
          setWelcome();
        }
      } catch { setWelcome(); }
    })();
  }, [userId]);

  function setWelcome() {
    setMessages([{
      role: 'assistant',
      content: "👋 Hello! I'm your **DzD SMM Panel AI Assistant**.\n\nI can help you with:\n- 📦 Service info (likes, followers, views...)\n- 💳 How to deposit funds\n- 🛒 How to place orders\n- 🔧 API access & reseller info\n- And much more!\n\nWhat can I help you with today?",
      type: 'initial',
    }]);
  }

  useEffect(() => { if (isOpen) setUnreadCount(0); }, [isOpen]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isTyping) return;
    const newHistory = [...aiHistory, { role: 'user', content: content.trim() }];
    setMessages(prev => [...prev, { role: 'user', content: content.trim() }]);
    setAiHistory(newHistory);
    setInputValue('');
    setShowEmojis(false);
    setIsTyping(true);

    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto';
    }

    fetch(`${HISTORY_API_BASE}/api/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, role: 'user', content: content.trim() }),
    }).catch(() => {});

    try {
      const res = await fetch(`${CHAT_WORKER_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: content.trim(), history: newHistory.slice(-10) }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const { reply } = await res.json();
      const aiReply = reply || "Sorry, I couldn't process that. Please try again.";
      setMessages(prev => [...prev, { role: 'assistant', content: aiReply }]);
      setAiHistory(prev => [...prev, { role: 'assistant', content: aiReply }]);
      fetch(`${HISTORY_API_BASE}/api/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, role: 'assistant', content: aiReply }),
      }).catch(() => {});
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "⚠️ Sorry, I'm having trouble connecting right now. Please try again or contact our support team.",
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const quickReplies = [
    "How to deposit? 💳",
    "Instagram Likes 📸",
    "API access 🔧",
    "Place an order 🛒",
  ];

  return (
    <>
      <style>{`
        /* ── Widget Shell ── */
        #dzdWidget {
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        /* ── Chat Window ── */
        #dzdWindow {
          margin-bottom: 12px;
          width: 380px;
          height: 580px;
          max-height: calc(100vh - 120px);
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.08);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transform-origin: bottom right;
          transition: transform 0.3s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.25s ease;
          border: 1px solid rgba(0,0,0,0.07);
        }
        #dzdWindow.closed {
          transform: scale(0.85) translateY(12px);
          opacity: 0;
          pointer-events: none;
        }

        /* ── Header ── */
        #dzdHeader {
          background: linear-gradient(135deg, #1a73e8 0%, #6c47ff 100%);
          padding: 16px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }
        .dzd-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255,255,255,0.22);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          position: relative;
        }
        .dzd-online-dot {
          position: absolute;
          bottom: 1px;
          right: 1px;
          width: 10px;
          height: 10px;
          background: #2ecc71;
          border-radius: 50%;
          border: 2px solid #fff;
        }
        .dzd-header-info { margin-left: 12px; flex: 1; }
        .dzd-header-name {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.3;
          letter-spacing: 0.01em;
        }
        .dzd-header-sub {
          color: rgba(255,255,255,0.78);
          font-size: 11px;
          margin-top: 1px;
        }
        .dzd-close-btn {
          background: rgba(255,255,255,0.15);
          border: none;
          border-radius: 50%;
          width: 30px;
          height: 30px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          transition: background 0.15s;
          flex-shrink: 0;
        }
        .dzd-close-btn:hover { background: rgba(255,255,255,0.28); }

        /* ── Messages ── */
        #dzdMessages {
          flex: 1;
          overflow-y: auto;
          padding: 18px 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #f7f8fc;
          scroll-behavior: smooth;
        }
        #dzdMessages::-webkit-scrollbar { width: 4px; }
        #dzdMessages::-webkit-scrollbar-track { background: transparent; }
        #dzdMessages::-webkit-scrollbar-thumb { background: #dde0ec; border-radius: 4px; }

        /* ── Message Row ── */
        .dzd-row {
          display: flex;
          flex-direction: column;
          animation: msgIn 0.22s ease forwards;
        }
        .dzd-row.user { align-items: flex-end; }
        .dzd-row.assistant { align-items: flex-start; }

        @keyframes msgIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Sender Label ── */
        .dzd-sender {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 4px;
        }
        .dzd-sender-icon {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #1a73e8, #6c47ff);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }
        .dzd-sender-name {
          font-size: 11px;
          color: #8b93a8;
          font-weight: 500;
          letter-spacing: 0.02em;
        }

        /* ── Bubble ── */
        .dzd-bubble {
          max-width: 82%;
          padding: 10px 14px;
          border-radius: 18px;
          font-size: 13.5px;
          line-height: 1.55;
          word-break: break-word;
        }
        .dzd-row.user .dzd-bubble {
          background: linear-gradient(135deg, #1a73e8, #4f5bf7);
          color: #ffffff;
          border-bottom-right-radius: 5px;
        }
        .dzd-row.assistant .dzd-bubble {
          background: #ffffff;
          color: #1e2235;
          border-top-left-radius: 5px;
          border: 1px solid #e8eaf4;
          box-shadow: 0 1px 4px rgba(0,0,0,0.05);
        }

        /* ── Markdown inside bubble ── */
        .dzd-bubble p { margin: 0 0 6px 0; }
        .dzd-bubble p:last-child { margin-bottom: 0; }
        .dzd-bubble ul, .dzd-bubble ol {
          margin: 6px 0;
          padding-left: 1.3em;
        }
        .dzd-bubble li { margin: 2px 0; }
        .dzd-bubble strong { font-weight: 600; }
        .dzd-bubble a {
          color: #1a73e8;
          text-decoration: underline;
          text-underline-offset: 2px;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .dzd-row.user .dzd-bubble a { color: #c8d9ff; }

        /* ── Tables ── */
        .dzd-bubble table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12.5px;
          margin: 8px 0;
          table-layout: fixed;
        }
        .dzd-bubble th {
          background: #f0f3ff;
          color: #3a4260;
          font-weight: 600;
          padding: 7px 10px;
          text-align: left;
          border-bottom: 2px solid #dde2f5;
          font-size: 11.5px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .dzd-bubble td {
          padding: 7px 10px;
          border-bottom: 1px solid #edf0f9;
          color: #2d3452;
          vertical-align: top;
        }
        .dzd-bubble tr:last-child td { border-bottom: none; }
        .dzd-bubble tr:nth-child(even) td { background: #f8f9fe; }

        /* ── Quick Replies ── */
        .dzd-quickreplies {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 7px;
          margin-top: 10px;
          width: 100%;
        }
        .dzd-qr-btn {
          background: #ffffff;
          border: 1.5px solid #dde2f5;
          border-radius: 12px;
          padding: 8px 10px;
          font-size: 12px;
          font-weight: 500;
          color: #3a5af5;
          cursor: pointer;
          text-align: left;
          line-height: 1.3;
          transition: all 0.15s ease;
        }
        .dzd-qr-btn:hover {
          background: #3a5af5;
          color: #ffffff;
          border-color: #3a5af5;
          transform: translateY(-1px);
          box-shadow: 0 3px 10px rgba(58,90,245,0.28);
        }

        /* ── Typing Indicator ── */
        .dzd-typing-bubble {
          background: #ffffff;
          border: 1px solid #e8eaf4;
          border-radius: 18px;
          border-top-left-radius: 5px;
          padding: 12px 16px;
          display: flex;
          gap: 5px;
          align-items: center;
          box-shadow: 0 1px 4px rgba(0,0,0,0.05);
        }
        .dzd-typing-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          animation: typingBounce 1.2s ease infinite;
        }
        .dzd-typing-dot:nth-child(1) { background: #1a73e8; animation-delay: 0s; }
        .dzd-typing-dot:nth-child(2) { background: #7c63f5; animation-delay: 0.18s; }
        .dzd-typing-dot:nth-child(3) { background: #6c47ff; animation-delay: 0.36s; }
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.6; }
          30% { transform: translateY(-5px); opacity: 1; }
        }

        /* ── Input Footer ── */
        #dzdFooter {
          padding: 12px 14px 14px;
          background: #ffffff;
          border-top: 1px solid #eef0f8;
          flex-shrink: 0;
        }
        .dzd-input-row {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          background: #f3f5fb;
          border-radius: 14px;
          padding: 8px 10px;
          transition: box-shadow 0.15s;
        }
        .dzd-input-row:focus-within {
          box-shadow: 0 0 0 2.5px rgba(58,90,245,0.22);
        }
        .dzd-emoji-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #8b93a8;
          padding: 2px;
          display: flex;
          align-items: center;
          flex-shrink: 0;
          transition: color 0.15s;
        }
        .dzd-emoji-btn:hover { color: #3a5af5; }
        .dzd-textarea {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          resize: none;
          font-size: 13.5px;
          line-height: 1.5;
          color: #1e2235;
          font-family: inherit;
          min-height: 22px;
          max-height: 90px;
          overflow-y: auto;
          padding: 0;
        }
        .dzd-textarea::placeholder { color: #aab0c4; }
        .dzd-textarea::-webkit-scrollbar { width: 0; }
        .dzd-send-btn {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: linear-gradient(135deg, #1a73e8, #6c47ff);
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
          transition: transform 0.12s, opacity 0.15s;
          align-self: flex-end;
        }
        .dzd-send-btn:hover:not(:disabled) { transform: scale(1.07); }
        .dzd-send-btn:active:not(:disabled) { transform: scale(0.94); }
        .dzd-send-btn:disabled { opacity: 0.35; cursor: default; }
        .dzd-powered {
          text-align: center;
          font-size: 10px;
          color: #b0b7cc;
          margin-top: 8px;
          letter-spacing: 0.02em;
        }

        /* ── Emoji Picker ── */
        .dzd-emoji-picker {
          position: absolute;
          bottom: 100%;
          left: 0;
          margin-bottom: 8px;
          background: #fff;
          border: 1px solid #e8eaf4;
          border-radius: 14px;
          padding: 10px;
          display: flex;
          gap: 6px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.1);
          z-index: 10;
        }
        .dzd-emoji-item {
          font-size: 20px;
          cursor: pointer;
          transition: transform 0.12s;
          line-height: 1;
          padding: 2px;
        }
        .dzd-emoji-item:hover { transform: scale(1.3); }

        /* ── Toggle Button ── */
        #dzdToggle {
          width: 58px;
          height: 58px;
          border-radius: 16px;
          background: linear-gradient(135deg, #1a73e8 0%, #6c47ff 100%);
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 4px 20px rgba(58,90,245,0.42), 0 2px 8px rgba(0,0,0,0.1);
          transition: transform 0.25s cubic-bezier(0.34, 1.4, 0.64, 1), box-shadow 0.2s;
          position: relative;
        }
        #dzdToggle:hover {
          transform: scale(1.08);
          box-shadow: 0 6px 28px rgba(58,90,245,0.52);
        }
        #dzdToggle.open { background: #3c4261; box-shadow: 0 4px 16px rgba(0,0,0,0.18); }
        .dzd-toggle-icon { transition: transform 0.3s cubic-bezier(0.34,1.2,0.64,1); }
        #dzdToggle.open .dzd-toggle-icon { transform: rotate(90deg); }

        /* ── Unread Badge ── */
        .dzd-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          width: 20px;
          height: 20px;
          background: #ff4757;
          color: white;
          font-size: 10px;
          font-weight: 700;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #fff;
          animation: badgePop 0.3s cubic-bezier(0.34,1.4,0.64,1);
        }
        @keyframes badgePop {
          from { transform: scale(0); }
          to   { transform: scale(1); }
        }

        /* ── Responsive ── */
        @media (max-width: 450px) {
          #dzdWidget { right: 12px; bottom: 12px; }
          #dzdWindow {
            width: calc(100vw - 24px);
            height: calc(100vh - 90px);
            max-height: calc(100vh - 90px);
          }
        }
      `}</style>

      <div id="dzdWidget">
        {/* Chat Window */}
        <div id="dzdWindow" className={isOpen ? '' : 'closed'}>

          {/* Header */}
          <div id="dzdHeader">
            <div className="dzd-avatar">
              <IconBot />
              <span className="dzd-online-dot" />
            </div>
            <div className="dzd-header-info">
              <div className="dzd-header-name">DzD AI Support ✦</div>
              <div className="dzd-header-sub">AI-powered · Multilingual · 24/7</div>
            </div>
            <button className="dzd-close-btn" onClick={() => setIsOpen(false)}>
              <IconX />
            </button>
          </div>

          {/* Messages */}
          <div id="dzdMessages" ref={chatMessagesRef}>
            {messages.map((msg, i) => (
              <div key={i} className={`dzd-row ${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div className="dzd-sender">
                    <div className="dzd-sender-icon"><IconBot /></div>
                    <span className="dzd-sender-name">AI Assistant</span>
                  </div>
                )}
                <div className="dzd-bubble">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                    components={{
                      a: ({ ...props }) => (
                        <a target="_blank" rel="noopener noreferrer" {...props}>
                          {props.children}<IconLink />
                        </a>
                      ),
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>

                {/* Quick Replies on first message */}
                {msg.type === 'initial' && i === 0 && (
                  <div className="dzd-quickreplies">
                    {quickReplies.map(btn => (
                      <button key={btn} className="dzd-qr-btn" onClick={() => sendMessage(btn)}>
                        {btn}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="dzd-row assistant">
                <div className="dzd-sender">
                  <div className="dzd-sender-icon"><IconBot /></div>
                  <span className="dzd-sender-name">AI is typing…</span>
                </div>
                <div className="dzd-typing-bubble">
                  <div className="dzd-typing-dot" />
                  <div className="dzd-typing-dot" />
                  <div className="dzd-typing-dot" />
                </div>
              </div>
            )}
          </div>

          {/* Input Footer */}
          <div id="dzdFooter">
            <div className="dzd-input-row" style={{ position: 'relative' }}>
              <button className="dzd-emoji-btn" onClick={() => setShowEmojis(e => !e)}>
                <IconSmile />
              </button>

              {showEmojis && (
                <div className="dzd-emoji-picker">
                  {emojis.map(e => (
                    <span key={e} className="dzd-emoji-item"
                      onClick={() => { setInputValue(v => v + e); setShowEmojis(false); }}>
                      {e}
                    </span>
                  ))}
                </div>
              )}

              <textarea
                ref={chatInputRef}
                className="dzd-textarea"
                value={inputValue}
                rows={1}
                placeholder="Ask anything in any language…"
                disabled={isTyping}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputValue); }
                }}
                onInput={e => {
                  const t = e.target as HTMLTextAreaElement;
                  t.style.height = 'auto';
                  t.style.height = Math.min(t.scrollHeight, 90) + 'px';
                }}
              />

              <button
                className="dzd-send-btn"
                onClick={() => sendMessage(inputValue)}
                disabled={!inputValue.trim() || isTyping}
              >
                <IconSend />
              </button>
            </div>
            <div className="dzd-powered">🤖 Powered by DzD · AI-powered · Responds in your language</div>
          </div>
        </div>

        {/* Toggle Button */}
        <button id="dzdToggle" className={isOpen ? 'open' : ''} onClick={() => setIsOpen(o => !o)}>
          {unreadCount > 0 && !isOpen && (
            <span className="dzd-badge">{unreadCount}</span>
          )}
          <span className="dzd-toggle-icon">
            {isOpen ? <IconX /> : <IconChat />}
          </span>
        </button>
      </div>
    </>
  );
}
