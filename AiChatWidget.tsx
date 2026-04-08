import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {
  MessageCircle, X, Send, Bot, Smile, ExternalLink, Sparkles
} from 'lucide-react';

// ============================================================
// 🔧 CONFIG — Change these
// ============================================================
const CHAT_WORKER_URL  = 'https://chat-worker.sitewasd2026.workers.dev'; // ← Your new worker URL
const HISTORY_API_BASE = 'https://chat-widget-api.sitewasd2026.workers.dev';    // ← Your existing history worker

interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: 'initial' | 'normal';
}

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
    chatMessagesRef.current?.scrollTo({ top: chatMessagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isTyping) return;

    const newHistory = [...aiHistory, { role: 'user', content: content.trim() }];
    setMessages(prev => [...prev, { role: 'user', content: content.trim() }]);
    setAiHistory(newHistory);
    setInputValue('');
    setShowEmojis(false);
    setIsTyping(true);

    // Save user msg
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

      // Save AI reply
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
    "How to deposit funds? 💳",
    "Instagram Likes info 📸",
    "Do you have API? 🔧",
    "How to place order? 🛒",
  ];

  return (
    <div
      id="aiChatWidget"
      className={`fixed right-4 sm:right-6 z-[9999] flex flex-col items-end font-sans pointer-events-none transition-all duration-300
        ${isOpen ? 'bottom-4 sm:bottom-6' : 'bottom-20 sm:bottom-6'}`}
    >
      {/* Chat Window */}
      <div className={`mb-4 flex flex-col bg-white dark:bg-[#0f172a] shadow-2xl transition-all duration-500 ease-in-out origin-bottom-right overflow-hidden pointer-events-auto
        ${isOpen
          ? 'scale-100 opacity-100 translate-y-0 w-[calc(100vw-2rem)] h-[80vh] max-h-[640px] sm:w-[400px] sm:h-[660px] rounded-3xl border border-slate-200 dark:border-white/10'
          : 'scale-0 opacity-0 translate-y-10 w-0 h-0 pointer-events-none'}`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-5 flex items-center justify-between text-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md ring-2 ring-white/20 relative">
              <Bot size={20} />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm tracking-wide">DzD AI Support</h3>
                <Sparkles size={12} className="text-yellow-300" />
              </div>
              <p className="text-[10px] opacity-90">AI-powered • Multilingual • 24/7</p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="p-1.5 hover:bg-white/10 rounded-full transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div ref={chatMessagesRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-[#020617] scroll-smooth">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-message-in`}>
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-1 ml-1">
                  <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center">
                    <Bot size={10} className="text-white" />
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">AI Assistant</span>
                </div>
              )}
              <div className={`max-w-[88%] p-3.5 rounded-2xl text-sm shadow-sm leading-relaxed
                ${msg.role === 'user'
                  ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-br-none'
                  : 'bg-white dark:bg-[#1e293b] dark:text-slate-200 border border-slate-200 dark:border-white/5 rounded-tl-none text-slate-800'}`}
              >
                <div className="whitespace-pre-wrap break-words prose prose-sm max-w-none dark:prose-invert prose-p:my-1 prose-li:my-0.5">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                    components={{
                      a: ({ ...props }) => (
                        <a className="text-blue-500 dark:text-blue-400 font-semibold underline hover:opacity-80 inline-flex items-center gap-0.5" target="_blank" {...props}>
                          {props.children} <ExternalLink size={10} />
                        </a>
                      ),
                      p: ({ children }) => <p className="mb-1.5 last:mb-0 leading-relaxed">{children}</p>,
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </div>

              {msg.type === 'initial' && i === 0 && (
                <div className="mt-3 flex flex-col gap-2 w-full">
                  <p className="text-[10px] text-slate-400 ml-1">Quick questions:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {quickReplies.map(btn => (
                      <button key={btn} onClick={() => sendMessage(btn)}
                        className="text-left px-3 py-2 bg-white dark:bg-slate-800 border border-blue-100 dark:border-white/5 rounded-xl text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all shadow-sm leading-tight">
                        {btn}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex flex-col items-start animate-message-in">
              <div className="flex items-center gap-1.5 mb-1 ml-1">
                <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center">
                  <Bot size={10} className="text-white" />
                </div>
                <span className="text-[10px] text-slate-400 font-medium">AI is thinking...</span>
              </div>
              <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-white/5 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                <div className="flex gap-1.5 items-center h-4">
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Footer */}
        <div className="p-4 border-t dark:border-white/5 bg-white dark:bg-[#0f172a] flex-shrink-0">
          <div className="relative flex items-end gap-2 bg-slate-100 dark:bg-white/5 rounded-2xl px-3 py-2 focus-within:ring-2 ring-blue-500/30 transition-all">
            <button onClick={() => setShowEmojis(!showEmojis)} className="text-slate-400 hover:text-blue-500 transition-colors pb-1 flex-shrink-0">
              <Smile size={19} />
            </button>
            {showEmojis && (
              <div className="absolute bottom-14 left-0 bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-2xl border dark:border-white/10 flex gap-2 z-10">
                {emojis.map(e => (
                  <button key={e} onClick={() => { setInputValue(p => p + e); setShowEmojis(false); }} className="text-xl hover:scale-125 transition-transform p-1">{e}</button>
                ))}
              </div>
            )}
            <textarea
              ref={chatInputRef}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputValue); } }}
              placeholder="Ask anything in any language..."
              rows={1}
              disabled={isTyping}
              className="flex-1 bg-transparent border-none py-1.5 text-sm focus:ring-0 outline-none resize-none dark:text-white scrollbar-hide disabled:opacity-50"
              style={{ maxHeight: '100px' }}
              onInput={e => { const t = e.target as HTMLTextAreaElement; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 100) + 'px'; }}
            />
            <button
              onClick={() => sendMessage(inputValue)}
              disabled={!inputValue.trim() || isTyping}
              className="text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-1.5 disabled:opacity-30 transition-all hover:scale-105 active:scale-95 flex-shrink-0 mb-0.5"
            >
              <Send size={16} />
            </button>
          </div>
          <p className="text-[9px] text-center text-slate-400 mt-2 font-medium">
            🤖 AI-powered • Responds in your language • Powered by DzD
          </p>
        </div>
      </div>

      {/* Toggle Button */}
      <div className="relative pointer-events-auto">
        {unreadCount > 0 && !isOpen && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 z-10 animate-bounce">
            {unreadCount}
          </span>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-16 h-16 rounded-2xl shadow-2xl flex items-center justify-center text-white transition-all duration-500 hover:scale-110 active:scale-95
            ${isOpen ? 'bg-slate-800 rotate-90' : 'bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 shadow-blue-500/40'}`}
        >
          {isOpen ? <X size={26} /> : <MessageCircle size={28} />}
        </button>
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes messageIn { from { opacity:0; transform:translateY(8px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        .animate-message-in { animation: messageIn 0.25s cubic-bezier(0.2,0.8,0.2,1) forwards; }
        .prose { color: inherit !important; }
        .prose strong { color: inherit !important; font-weight: 700; }
        .prose ul { padding-left: 1.2em; }
        .prose li { margin: 2px 0; }
      `}</style>
    </div>
  );
}
