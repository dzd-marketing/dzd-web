import React, { useState, useEffect, useCallback } from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  Loader2,
  Heart,
  UserPlus,
  Zap,
  SmilePlus,
  X,
  Target,
  Lock,
  Rss,
  ChevronDown 
} from 'lucide-react';

const WORKER_URL = import.meta.env.VITE_WORKER_URL;

interface WhatsAppBoostProps {
  user: any; 
  fetchBalance: (uid: string) => void; 
}

export default function WhatsAppBoostView({ 
  user, 
  fetchBalance: syncAppBalance
}: WhatsAppBoostProps) {
  
  const [totalBalance, setTotalBalance] = useState<string>("0.00");
  const [loading, setLoading] = useState({ balance: false, executing: false, sessions: false });
  const [link, setLink] = useState('');
  const [type, setType] = useState<'follow' | 'react' | 'subscribe'>('follow');
  
  // 🎯 Quantity options (Drop-down)
  const [quantityOptions, setQuantityOptions] = useState<number[]>([]);
  const [selectedQuantity, setSelectedQuantity] = useState<number>(0);
  const [totalSessions, setTotalSessions] = useState<number>(0);
  
  const [selectedEmojis, setSelectedEmojis] = useState<string[]>(["❤️"]);
  const [isEmojiMenuOpen, setIsEmojiMenuOpen] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null);

  const allEmojis = Array.from(new Set([
    "❤️", "💙", "💚", "💛", "🤍", "🖤", "🧡", "💜", "🤎", "❣️",
    "😂", "🤣", "🤭", "🙈", "😹", "🤪", "😆", "😝", "😭", "😔", "😏", "😃", "😍", "😪", "😒", "😡", "🙄", "🔥", "💯", "🚀", "💎",
    "👍", "👎", "👊", "👌", "🙏", "🤝", "🎉", "✨", "🎀", "🎭", "👑",
    "🌝", "🌚", "🌈", "⚡", "🌟", "🍀", "🌸", "🍭", "🧿", "👻",
    "🫶", "😙", "🙌", "❤️‍🩹", "👀", "🇱🇰", "🫣", "🏏", "🏆", "❤️‍🔥", "😼", "☺️", "🙂‍↔️", "💗", "🩵", "💓", "👏", "🥎", "🤤", "😀", "😌", "😳", "🥺", "💀", "💟", "😸", "🤟", "🫀", "💆‍♂️", "😉", "💞", "💪", "😘", "🫡"
  ]));
  
  const cleanBaseUrl = WORKER_URL?.replace(/\/$/, "");

  // 🎯 USERS_PER_APP constant (Bot script එකට match වෙන්න ඕන)
  const USERS_PER_APP = 55;

  // ═══════════════════════════════════════════
  // 🎯 GENERATE DROP-DOWN OPTIONS (CUMULATIVE)
  // 260 → [55, 110, 165, 220, 260]
  // ═══════════════════════════════════════════
  const generateQuantityOptions = (totalCount: number): number[] => {
    if (totalCount <= 0) return [0];
    
    const options: number[] = [];
    let current = 0;
    
    while (current < totalCount) {
      current = Math.min(current + USERS_PER_APP, totalCount);
      options.push(current);
    }
    
    return options;
  };

  // ═══════════════════════════════════════════
  // 🎯 FETCH SESSIONS & GENERATE OPTIONS
  // ═══════════════════════════════════════════
  const fetchSessionData = useCallback(async () => {
    setLoading(prev => ({ ...prev, sessions: true }));
    try {
      const response = await fetch('/api/send-signal?action=sessions'); 
      const data = await response.json();
      
      if (data.success) {
        const totalCount = parseInt(data.count) || 0;
        setTotalSessions(totalCount);
        
        // 🎯 Generate drop-down options (CUMULATIVE)
        const options = generateQuantityOptions(totalCount);
        setQuantityOptions(options);
        
        // 🎯 Default: first option (55)
        if (options.length > 0) {
          setSelectedQuantity(options[0]);
        }
        
        console.log(`📊 Total Sessions: ${totalCount}`);
        console.log(`📋 Quantity Options: [${options.join(', ')}]`);
      }
    } catch (error) {
      console.error("Session Fetch Error:", error);
    } finally {
      setLoading(prev => ({ ...prev, sessions: false }));
    }
  }, []);

  // 🎯 Cost calculation
  const currentQty = selectedQuantity || 0;
  let totalCost = 0;
  if (type === 'follow') {
    totalCost = (currentQty * 35) / 100;
  } else if (type === 'subscribe') {
    totalCost = 150;
  }

  const refreshBalance = useCallback(async (uid: string) => {
    if (!uid || !cleanBaseUrl) return;
    setLoading(prev => ({ ...prev, balance: true }));
    try {
      const response = await fetch(`${cleanBaseUrl}/get-balance?userId=${uid}`);
      const data = await response.json();
      setTotalBalance(parseFloat(data.total_balance || 0).toFixed(2));
      syncAppBalance(uid);
    } catch (error) { console.error(error); } finally { setLoading(prev => ({ ...prev, balance: false })); }
  }, [cleanBaseUrl, syncAppBalance]);

  useEffect(() => {
    fetchSessionData();
    if (user?.uid) {
      refreshBalance(user.uid);
      const interval = setInterval(() => refreshBalance(user.uid), 20000);
      return () => clearInterval(interval);
    }
  }, [user?.uid, refreshBalance, fetchSessionData]);

  // ═══════════════════════════════════════════
  // 🎯 HANDLE EXECUTE
  // ═══════════════════════════════════════════
  const handleExecute = async () => {
    if (type === 'subscribe') {
        if (!link.includes('@newsletter')) {
            setStatus({ type: 'error', msg: 'INVALID JID (Ex: 12345@newsletter)' });
            return;
        }
    } else {
        if (!link.includes('whatsapp.com/channel/')) {
            setStatus({ type: 'error', msg: 'INVALID CHANNEL LINK' });
            return;
        }
    }

    if (type === 'react') {
      setLoading(prev => ({ ...prev, executing: true }));
      const res = await fetch(`/api/reactValidation?url=${encodeURIComponent(link)}`);
      const data = await res.json();
      
      if (!data.success) {
          setStatus({ type: 'error', msg: 'ACCESS DENIED: CHANNEL DESCRIPTION MUST CONTAIN "REACT"' });
          setLoading(prev => ({ ...prev, executing: false }));
          return;
      }
    }

    if (parseFloat(totalBalance) < totalCost) {
      setStatus({ type: 'error', msg: 'INSUFFICIENT BALANCE' });
      return;
    }

    setLoading(prev => ({ ...prev, executing: true }));
    setStatus(null);

    try {
      if (totalCost > 0) {
        const payRes = await fetch(`${cleanBaseUrl}/deduct-balance`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            userId: user.uid, 
            amount: totalCost, 
            description: type === 'subscribe' ? `Channel Sub: ${link}` : `WA ${type} Boost` 
          })
        });
        if (!payRes.ok) throw new Error("Payment Failed");
      }

      let signalRes;
      
      if (type === 'subscribe') {
        signalRes = await fetch('/api/send-signal?action=addChannel', {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            channelJid: link.trim(),
            emojiList: selectedEmojis
          })
        });
      } else {
        // ═══════════════════════════════════════
        // 🎯 BUILD SIGNAL PAYLOAD (with selected quantity)
        // ═══════════════════════════════════════
        const signalPayload: any = {
            type: type,
            targetJid: link.trim(),
            emojiList: type === 'react' ? selectedEmojis : [],
            timestamp: Date.now()
        };

        // 🎯 Split SELECTED quantity into APP_IDs (cumulative → batches)
        // Example: 260 → APP_ID_1: 55, APP_ID_2: 55, APP_ID_3: 55, APP_ID_4: 55, APP_ID_5: 40
        let remaining = currentQty;
        let appIdCounter = 1;
        
        while (remaining > 0) {
            const batchSize = Math.min(remaining, USERS_PER_APP);
            signalPayload[`APP_ID_${appIdCounter}`] = batchSize.toString(); 
            remaining -= batchSize;
            appIdCounter++;
        }

        console.log('📤 Sending Signal:', signalPayload);

        signalRes = await fetch('/api/send-signal', {
          method: "POST", 
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(signalPayload)
        });
      }

      if (signalRes && signalRes.ok) {
        setStatus({ 
            type: 'success', 
            msg: type === 'subscribe' ? 'CHANNEL REGISTERED SUCCESSFULLY' : 'STRIKE INITIATED SUCCESSFULLY' 
        });
        setLink('');
        refreshBalance(user.uid);
      } else {
        throw new Error("Action Failed");
      }
    } catch (err) {
      setStatus({ type: 'error', msg: "PROTOCOL SYNC ERROR" });
    } finally {
      setLoading(prev => ({ ...prev, executing: false }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#020617] pt-24 pb-10 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-400 italic tracking-tighter uppercase leading-none">DzD WA BOOST</h1>
            <p className="text-[8px] font-bold text-slate-400 tracking-[0.3em] uppercase mt-1">Multi-Node Distribution Logic</p>
        </div>

        <div className="bg-white dark:bg-[#0f172a]/80 rounded-[2.5rem] border border-slate-200 dark:border-white/5 shadow-2xl overflow-hidden backdrop-blur-xl">
          <div className="p-1">
            <div className="px-6 py-6 bg-gradient-to-br from-blue-600 to-blue-900 rounded-[2.3rem] text-white relative overflow-hidden">
                <Zap className="absolute right-[-5px] top-[-5px] w-24 h-24 opacity-10 rotate-12" />
                <div className="relative z-10 flex justify-between items-center">
                  <div>
                    <p className="text-blue-100 text-[9px] font-black uppercase tracking-widest opacity-80">Credits Available</p>
                    <h3 className="text-2xl font-black tabular-nums tracking-tight">LKR {totalBalance}</h3>
                  </div>
                  <div className="bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
                     <span className="text-[9px] font-black uppercase tracking-tighter">{loading.balance ? 'Updating...' : 'Verified'}</span>
                  </div>
                </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => setType('follow')} className={`py-3 px-1 rounded-2xl border-2 transition-all flex flex-col items-center relative ${type === 'follow' ? 'border-blue-500 bg-blue-500/5' : 'border-slate-100 dark:border-white/5 opacity-50'}`}>
                <UserPlus className={`${type === 'follow' ? 'text-blue-500' : ''}`} size={18} />
                <span className="font-black text-[9px] mt-1 dark:text-white uppercase">Followers</span>
              </button>
              
              <button onClick={() => setType('react')} className={`py-3 px-1 rounded-2xl border-2 transition-all flex flex-col items-center ${type === 'react' ? 'border-cyan-500 bg-cyan-500/5' : 'border-slate-100 dark:border-white/5 opacity-50'}`}>
                <Heart className={`${type === 'react' ? 'text-cyan-500' : ''}`} size={18} />
                <span className="font-black text-[9px] mt-1 dark:text-white uppercase">Reactions</span>
              </button>

              <button onClick={() => setType('subscribe')} className={`py-3 px-1 rounded-2xl border-2 transition-all flex flex-col items-center relative ${type === 'subscribe' ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-100 dark:border-white/5 opacity-50'}`}>
                <div className="absolute -top-2 -right-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[7px] font-black px-1.5 py-0.5 rounded-full shadow-lg animate-bounce">NEW</div>
                <Rss className={`${type === 'subscribe' ? 'text-emerald-500' : ''}`} size={18} />
                <span className="font-black text-[9px] mt-1 dark:text-white uppercase">Sub React</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {type === 'subscribe' ? 'Channel JID' : 'Channel Link'}
              </label>
              <input 
                type="text"
                placeholder={type === 'subscribe' ? "Example: 123456789@newsletter" : "https://whatsapp.com/channel/..."}
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-5 text-xs font-bold dark:text-white outline-none focus:ring-2 ring-blue-500/20"
              />
              {type === 'subscribe' && (
                <p className="text-[8px] text-emerald-500 font-bold uppercase ml-1 opacity-70">Lifetime Auto-React Subscription</p>
              )}
            </div>

            {(type === 'react' || type === 'subscribe') && (
              <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {type === 'subscribe' ? 'Subscription Emoji Mix' : 'Reaction Mix (Max 10)'}
                </label>
                <div className="flex flex-wrap gap-2 p-2 bg-slate-50 dark:bg-black/20 rounded-2xl border border-slate-100 dark:border-white/5">
                  {selectedEmojis.map(emoji => (
                    <button key={emoji} onClick={() => setSelectedEmojis(selectedEmojis.filter(e => e !== emoji))} className="bg-white dark:bg-white/5 p-2 rounded-xl text-sm shadow-sm flex items-center group">
                      {emoji} <X size={10} className="ml-1 text-red-500" />
                    </button>
                  ))}
                  <button onClick={() => setIsEmojiMenuOpen(!isEmojiMenuOpen)} className="p-2 rounded-xl bg-blue-500 text-white shadow-lg active:scale-90 transition-transform">
                    <SmilePlus size={16} />
                  </button>
                </div>
                {isEmojiMenuOpen && (
                  <div className="grid grid-cols-6 gap-2 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-white/10 shadow-xl max-h-40 overflow-y-auto z-50">
                    {allEmojis.map(emoji => (
                      <button key={emoji} onClick={() => { if(selectedEmojis.length < 10 && !selectedEmojis.includes(emoji)) setSelectedEmojis([...selectedEmojis, emoji]); setIsEmojiMenuOpen(false); }} className="h-10 flex items-center justify-center text-lg hover:bg-blue-500/10 rounded-lg transition-colors">{emoji}</button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════ */}
            {/* 🎯 QUANTITY DROP-DOWN (CUMULATIVE) */}
            {/* ═══════════════════════════════════════════ */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                        {type === 'subscribe' ? 'Status' : 'Active Users'}
                    </label>
                    
                    {type === 'subscribe' ? (
                        <div className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-5 text-xs font-black dark:text-white flex items-center justify-between h-[52px]">
                            <span>MONTH</span>
                            <Lock size={12} className="text-slate-500 opacity-50" />
                        </div>
                    ) : (
                        <div className="relative">
                            <select
                                value={selectedQuantity}
                                onChange={(e) => setSelectedQuantity(parseInt(e.target.value))}
                                disabled={loading.sessions}
                                className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/5 rounded-2xl py-4 px-5 text-xs font-black dark:text-white outline-none focus:ring-2 ring-blue-500/20 appearance-none cursor-pointer pr-10 h-[52px]"
                            >
                                {loading.sessions ? (
                                    <option>Loading...</option>
                                ) : (
                                    quantityOptions.map((qty, idx) => (
                                        <option key={idx} value={qty}>
                                            {qty} Users
                                        </option>
                                    ))
                                )}
                            </select>
                            <ChevronDown 
                                size={16} 
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            />
                        </div>
                    )}
                </div>
                <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Total Cost</label>
                    <div className="w-full bg-blue-500/5 border border-blue-500/20 rounded-2xl py-4 px-5 text-center flex items-center justify-center h-[52px]">
                        <span className="text-[11px] font-black text-blue-500">
                            {totalCost > 0 ? `LKR ${totalCost.toFixed(2)}` : 'FREE'}
                        </span>
                    </div>
                </div>
            </div>

            {/* 🎯 Total Sessions Info */}
            {!loading.sessions && totalSessions > 0 && (
                <div className="text-center text-[8px] font-bold text-slate-400 uppercase tracking-widest opacity-70">
                    Total Sessions: {totalSessions} | Nodes: {quantityOptions.length}
                </div>
            )}

            <button
              onClick={handleExecute}
              disabled={loading.executing || !link || ( (type === 'react' || type === 'subscribe') && selectedEmojis.length === 0) || (type !== 'subscribe' && selectedQuantity === 0)}
              className={`w-full py-5 rounded-[1.5rem] font-black text-[11px] uppercase tracking-[0.2em] transition-all active:scale-[0.98] disabled:opacity-20 text-white shadow-xl ${
                type === 'subscribe' ? 'bg-gradient-to-r from-emerald-600 to-teal-800' : 'bg-gradient-to-r from-blue-600 to-blue-800'
              }`}
            >
              {loading.executing ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  <span>PROCESSING REQUEST...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Target size={18} />
                  <span>{type === 'subscribe' ? 'ACTIVATE SUBSCRIPTION' : 'INITIATE DZD STRIKE'}</span>
                </div>
              )}
            </button>

            {status && (
              <div className={`flex items-center gap-3 p-4 rounded-2xl border text-[9px] font-black uppercase tracking-tight animate-in zoom-in ${status.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
                {status.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                {status.msg}
              </div>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-[8px] font-bold text-slate-400 uppercase tracking-widest opacity-60">
          Node Distribution Protocol Active<br/>
          Secure Cloud Infrastructure • DzD Automation
        </p>
      </div>
    </div>
  );
}
