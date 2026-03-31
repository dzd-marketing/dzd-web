// import React, { useState, useEffect, useRef } from 'react';
// import ReactMarkdown from 'react-markdown';
// import remarkGfm from 'remark-gfm';
// import rehypeRaw from 'rehype-raw';
// import { 
//   MessageCircle, X, Send, Bot, Smile, ExternalLink
// } from 'lucide-react';

// interface Message {
//   role: 'user' | 'assistant';
//   content: string;
//   type?: 'initial' | 'language' | 'normal';
// }

// export default function AIChatWidget() {
//   const [isOpen, setIsOpen] = useState(false);
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [inputValue, setInputValue] = useState('');
//   const [showEmojis, setShowEmojis] = useState(false);
//   const [step, setStep] = useState(1); 
//   const [unreadCount, setUnreadCount] = useState(0);
  
//   const chatMessagesRef = useRef<HTMLDivElement>(null);
//   const chatInputRef = useRef<HTMLTextAreaElement>(null);

//   const API_BASE = "https://chat-widget-api.sitewasd2026.workers.dev";
//   const emojis = ['😊', '👋', '👍', '❤️', '🔥', '🙏', '😮', '😢'];

//   const [userId] = useState(() => {
//     const loggedInEmail = localStorage.getItem('user_email'); 
//     if (loggedInEmail) return loggedInEmail; 
//     const savedId = localStorage.getItem('dzd_user_id');
//     if (savedId) return savedId;
//     const newId = 'user_' + Math.random().toString(36).substr(2, 9);
//     localStorage.setItem('dzd_user_id', newId);
//     return newId;
//   });

//   useEffect(() => {
//     const fetchHistory = async () => {
//       try {
//         const response = await fetch(`${API_BASE}/api/history?user_id=${userId}`);
//         const data = await response.json();
//         if (Array.isArray(data) && data.length > 0) {
//           setMessages(data.map((m: any) => ({
//             role: m.role === 'admin' ? 'assistant' : m.role,
//             content: m.content
//           })));
//           setStep(3);
//         } else {
//           setMessages([{
//             role: 'assistant',
//             content: "Hello, Do you need any help? 👋",
//             type: 'initial'
//           }]);
//           setStep(1);
//           if (!isOpen) setUnreadCount(1);
//         }
//       } catch (e) {
//         console.error('History load error:', e);
//       }
//     };
//     fetchHistory();
//   }, [userId]);

//   useEffect(() => {
//     if (isOpen) setUnreadCount(0);
//   }, [isOpen]);

//   useEffect(() => {
//     if (chatMessagesRef.current) {
//       chatMessagesRef.current.scrollTo({
//         top: chatMessagesRef.current.scrollHeight,
//         behavior: 'smooth'
//       });
//     }
//   }, [messages]);

//   const sendMessage = async (content: string) => {
//     if (!content.trim()) return;
//     const userMsg: Message = { role: 'user', content: content.trim() };
//     setMessages(prev => [...prev, userMsg]);
//     setInputValue('');
//     setShowEmojis(false);
//     if (step === 1) {
//       try {
//         await fetch('/api/send-ticket', {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({
//             subject: `Chat Support: ${content.trim()}`, 
//             priority: 'Medium',
//             description: `User started a chat session. \nInitial Inquiry: ${content.trim()}`,
//             userEmail: userId.includes('@') ? userId : 'chat-widget@user.com', 
//             userName: userId, 
//             userId: userId
//           }),
//         });
//       } catch (error) {
//         console.error('Email sending error:', error);
//       }
//       setTimeout(() => {
//         setMessages(prev => [...prev, {
//           role: 'assistant',
//           content: "Please select your preferred language to continue.",
//           type: 'language'
//         }]);
//         setStep(2);
//       }, 800);
//     } else if (step === 2) {
//       setStep(3);
//     }
//     try {
//       await fetch(`${API_BASE}/api/send`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ user_id: userId, role: 'user', content: content.trim() })
//       });
//     } catch (error) {
//       console.error('Send error:', error);
//     }
//   };

//   return (
//     // මෙතන pointer-events-none දැම්මා, එවිට යට තියෙන බටන්ස් ඔබන්න පුළුවන්
//     <div id="aiChatWidget" className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-[9999] flex flex-col items-end font-sans pointer-events-none">
      
//       {/* Chat Window */}
//       {/* මෙතන pointer-events-auto දැම්මා, එවිට චැට් එක ඇතුළේ වැඩ කරන්න පුළුවන් */}
//       <div className={`
//         mb-4 flex flex-col bg-white dark:bg-[#0f172a] shadow-2xl transition-all duration-500 ease-in-out origin-bottom-right overflow-hidden pointer-events-auto
//         ${isOpen ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-10 pointer-events-none'}
//         w-[calc(100vw-2rem)] h-[75vh] max-h-[600px] sm:w-[400px] sm:h-[650px] rounded-3xl border border-slate-200 dark:border-white/10
//       `}>
        
//         {/* Header */}
//         <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-5 flex items-center justify-between text-white">
//           <div className="flex items-center gap-3">
//             <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md ring-2 ring-white/10">
//               <Bot size={22} />
//             </div>
//             <div>
//               <h3 className="font-bold text-sm tracking-wide">DzD Support</h3>
//               <p className="text-[10px] opacity-90 flex items-center gap-1">
//                 <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> Online
//               </p>
//             </div>
//           </div>
//           <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/10 rounded-full transition-colors">
//             <X size={20} />
//           </button>
//         </div>

//         {/* Messages Container */}
//         <div 
//           ref={chatMessagesRef} 
//           className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-[#020617] scroll-smooth"
//         >
//           {messages.map((msg, index) => (
//             <div key={index} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-message-in`}>
//               <div className={`
//                 max-w-[85%] p-3.5 rounded-2xl text-sm shadow-sm leading-relaxed transition-all
//                 ${msg.role === 'user' 
//                   ? 'bg-blue-600 text-white rounded-br-none shadow-blue-500/20' 
//                   : 'bg-white dark:bg-[#1e293b] dark:text-slate-200 border border-slate-200 dark:border-white/5 rounded-tl-none text-slate-800'}
//               `}>
//                 <div className="whitespace-pre-wrap break-words">
//                   <ReactMarkdown 
//                     remarkPlugins={[remarkGfm]} 
//                     rehypePlugins={[rehypeRaw]}
//                     components={{
//                       a: ({...props}) => <a className="text-blue-500 dark:text-blue-400 font-bold underline hover:opacity-80 transition-opacity inline-flex items-center gap-1" target="_blank" {...props}>{props.children} <ExternalLink size={12}/></a>,
//                       p: ({children}) => <p className="mb-2 last:mb-0 leading-normal">{children}</p>
//                     }}
//                   >
//                     {msg.content}
//                   </ReactMarkdown>
//                 </div>
//               </div>

//               {msg.type === 'initial' && step === 1 && (
//                 <div className="mt-3 flex flex-col gap-2 w-full animate-in fade-in slide-in-from-left-2 delay-300">
//                   {["How to deposit funds?", "How to place order?", "Another question"].map(btn => (
//                     <button key={btn} onClick={() => sendMessage(btn)} className="text-left w-fit px-4 py-2 bg-white dark:bg-slate-800 border border-blue-100 dark:border-white/5 rounded-xl text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm">
//                       {btn}
//                     </button>
//                   ))}
//                 </div>
//               )}

//               {msg.type === 'language' && step === 2 && (
//                 <div className="mt-3 flex gap-2 animate-in fade-in zoom-in-95 delay-200">
//                   <button onClick={() => sendMessage("English")} className="px-5 py-2 bg-blue-600 text-white rounded-full text-xs font-semibold hover:bg-blue-700 transition-colors shadow-md">English</button>
//                   <button onClick={() => sendMessage("සිංහල")} className="px-5 py-2 bg-purple-600 text-white rounded-full text-xs font-semibold hover:bg-purple-700 transition-colors shadow-md">සිංහල</button>
//                 </div>
//               )}
//             </div>
//           ))}
//         </div>

//         {/* Footer */}
//         <div className="p-4 border-t dark:border-white/5 bg-white dark:bg-[#0f172a]">
//           <p className="text-[10px] text-center text-slate-400 mb-3 font-medium">
//               Messages will be automatically deleted within a week.
//           </p>

//           <div className="relative flex items-center gap-2 bg-slate-100 dark:bg-white/5 rounded-2xl px-4 py-1.5 focus-within:ring-2 ring-blue-500/20 transition-all">
//             <button 
//               onClick={() => setShowEmojis(!showEmojis)}
//               className="text-slate-400 hover:text-blue-500 transition-colors"
//             >
//               <Smile size={20} />
//             </button>
            
//             {showEmojis && (
//               <div className="absolute bottom-14 left-0 bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-2xl border dark:border-white/10 flex gap-2 z-10 animate-in slide-in-from-bottom-2">
//                 {emojis.map(e => (
//                   <button key={e} onClick={() => { setInputValue(prev => prev + e); setShowEmojis(false); }} className="text-xl hover:scale-125 transition-transform p-1">{e}</button>
//                 ))}
//               </div>
//             )}

//             <textarea
//               ref={chatInputRef}
//               value={inputValue}
//               onChange={(e) => setInputValue(e.target.value)}
//               onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputValue); }}}
//               placeholder="Type a message..."
//               rows={1}
//               className="flex-1 bg-transparent border-none py-2 text-sm focus:ring-0 outline-none resize-none dark:text-white scrollbar-hide"
//             />
            
//             <button 
//               onClick={() => sendMessage(inputValue)}
//               disabled={!inputValue.trim()}
//               className="text-blue-600 disabled:opacity-20 transition-all hover:translate-x-1"
//             >
//               <Send size={20} />
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Main Toggle Button */}
//       {/* මෙතන pointer-events-auto දැම්මා, එවිට ටොගල් බටන් එක ඔබන්න පුළුවන් */}
//       <div className="relative group pointer-events-auto">
//         {unreadCount > 0 && !isOpen && (
//           <span className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 z-[10000] animate-bounce">
//             {unreadCount}
//           </span>
//         )}
//         <button 
//           onClick={() => setIsOpen(!isOpen)} 
//           className={`
//             w-16 h-16 rounded-2xl shadow-2xl flex items-center justify-center text-white transition-all duration-500 hover:scale-110 active:scale-95
//             ${isOpen ? 'bg-slate-800 rotate-90' : 'bg-gradient-to-tr from-blue-600 to-purple-600 shadow-blue-500/30'}
//           `}
//         >
//           {isOpen ? <X size={28} /> : <MessageCircle size={30} />}
//         </button>
//       </div>

//       <style jsx global>{`
//         .scrollbar-hide::-webkit-scrollbar { display: none; }
//         .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        
//         @keyframes messageIn {
//           from { opacity: 0; transform: translateY(10px) scale(0.95); }
//           to { opacity: 1; transform: translateY(0) scale(1); }
//         }
//         .animate-message-in {
//           animation: messageIn 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
//         }
//       `}</style>
//     </div>
//   );
// }
