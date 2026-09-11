import React, { useState, useEffect, useRef } from 'react';
import {
  Ticket,
  CheckCircle,
  Clock,
  ArrowUpRight,
  X,
  Send,
  Loader,
  Inbox,
  Paperclip,
  AlertCircle,
  Check,
  FileText,
  HelpCircle,
  Sparkles,
  MessageSquare,
  ChevronRight,
  User,
  ShieldCheck,
  Settings,
  Filter
} from 'lucide-react';
import { db } from './firebase';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';

interface ReplyItem {
  id: string;
  sender: 'user' | 'support';
  text: string;
  createdAt: string;
}

interface TicketItem {
  id: string;
  category: string;
  subcategory?: string;
  orderId?: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  userEmail: string;
  userName: string;
  userId: string;
  attachmentName?: string;
  replies?: ReplyItem[];
}

const statusColors: Record<string, string> = {
  Open: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
  'In Progress': 'text-blue-500 bg-blue-500/10 border-blue-500/20',
  Resolved: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
  Closed: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
};

const ADMIN_EMAILS = [
  'support@dzd-marketing.site',
  'educatelux1@gmail.com',
  'aadilmax2023@gmail.com',
  'uvaktrading@gmail.com'
];

export default function TicketsView({ scrollContainerRef }: { scrollContainerRef?: React.RefObject<HTMLDivElement> }) {
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'my-tickets' | 'admin-panel'>('my-tickets');

  const [category, setCategory] = useState<string>('Order Problem');
  const [subcategory, setSubcategory] = useState<string>('Refill');
  const [orderId, setOrderId] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successTicketId, setSuccessTicketId] = useState('');
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [globalTickets, setGlobalTickets] = useState<TicketItem[]>([]);

  // Selected Ticket for Thread / Reply Modal
  const [activeTicket, setActiveTicket] = useState<TicketItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string>('');

  // Subcategories mapping per Category
  const subcategoryMap: Record<string, string[]> = {
    'Order Problem': ['Refill', 'Cancel', 'Speed up', 'Other'],
    'Payment Problem': ['Deposit Not Credited', 'Payment Failed', 'Double Charged', 'Other'],
  };

  // ─── Auth using localStorage ──────────────────────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      try {
        const userData = JSON.parse(storedUser);
        const userEmail = userData.email || '';
        setUser({
          email: userEmail,
          fullName: userData.fullName || userData.displayName || userData.username,
          uid: userData.uid,
          photoURL: userData.photoURL || null
        });

        // Check if user email is an admin
        const checkAdmin = ADMIN_EMAILS.includes(userEmail.toLowerCase());
        setIsAdmin(checkAdmin);
        if (checkAdmin) {
          setViewMode('admin-panel');
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
        setUser(null);
      }
    } else {
      setUser(null);
    }
  }, []);

  // ─── Load tickets from Firestore & localStorage ───────────────────────────
  const loadAllTickets = async () => {
    let fsTickets: TicketItem[] = [];
    try {
      const querySnapshot = await getDocs(collection(db, 'tickets'));
      querySnapshot.forEach((docSnap) => {
        fsTickets.push({ id: docSnap.id, ...docSnap.data() } as TicketItem);
      });
      if (fsTickets.length > 0) {
        fsTickets.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      }
    } catch (e) {
      console.warn('Firestore load tickets notice:', e);
    }

    try {
      const globalData = localStorage.getItem('all_support_tickets_global');
      let gTickets: TicketItem[] = fsTickets.length > 0 ? fsTickets : (globalData ? JSON.parse(globalData) : []);

      if (user?.uid) {
        const userData = localStorage.getItem(`supportTickets_${user.uid}`);
        let uTickets: TicketItem[] = userData ? JSON.parse(userData) : [];
        
        const combined = [...uTickets];
        gTickets.forEach(gt => {
          if (!combined.some(ct => ct.id === gt.id)) {
            combined.push(gt);
          }
        });
        const userFiltered = gTickets.filter(t => t.userId === user.uid || t.userEmail === user.email);
        setTickets(userFiltered.length > 0 ? userFiltered : uTickets);
        setGlobalTickets(gTickets.length > 0 ? gTickets : combined);
      } else {
        setTickets(gTickets);
        setGlobalTickets(gTickets);
      }
    } catch (e) {
      console.error("Error loading tickets:", e);
    }
  };

  useEffect(() => {
    loadAllTickets();
  }, [user]);

  const saveGlobalTickets = async (updatedGlobal: TicketItem[]) => {
    setGlobalTickets(updatedGlobal);
    localStorage.setItem('all_support_tickets_global', JSON.stringify(updatedGlobal));

    if (user?.uid) {
      const userFiltered = updatedGlobal.filter(t => t.userId === user.uid || t.userEmail === user.email);
      setTickets(userFiltered);
      localStorage.setItem(`supportTickets_${user.uid}`, JSON.stringify(userFiltered));
    }

    try {
      for (const t of updatedGlobal) {
        await setDoc(doc(db, 'tickets', t.id), t, { merge: true });
      }
    } catch (e) {
      console.warn('Firestore sync ticket error:', e);
    }
  };

  // Handle Category Change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setCategory(val);
    if (subcategoryMap[val]) {
      setSubcategory(subcategoryMap[val][0]);
    } else {
      setSubcategory('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSubmitting(true);

    try {
      const ticketSubject = subcategory 
        ? `${category} - ${subcategory}${orderId ? ` (#${orderId})` : ''}`
        : `${category}${orderId ? ` (#${orderId})` : ''}`;

      const fullDescription = [
        `Category: ${category}`,
        subcategory ? `Subcategory: ${subcategory}` : null,
        orderId ? `Order/Tx ID: ${orderId}` : null,
        selectedFile ? `Attachment: ${selectedFile.name}` : null,
        `\nMessage:\n${message}`
      ].filter(Boolean).join('\n');

      let ticketId = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;

      try {
        const response = await fetch('/api/send-ticket', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: ticketSubject,
            priority: 'Medium',
            description: fullDescription,
            userEmail: user?.email || 'guest@dzd.com',
            userName: user?.fullName || user?.email?.split('@')[0] || 'User',
            userId: user?.uid || 'guest'
          }),
        });

        const result = await response.json();
        if (result.success && result.ticketId) {
          ticketId = result.ticketId;
        }
      } catch (apiError) {
        console.warn('API send ticket warning (saved locally):', apiError);
      }

      const newTicket: TicketItem = {
        id: ticketId,
        category,
        subcategory,
        orderId,
        description: message,
        priority: 'Medium',
        status: 'Open',
        createdAt: new Date().toISOString(),
        userEmail: user?.email || 'guest@dzd.com',
        userName: user?.fullName || 'Customer',
        userId: user?.uid || 'guest',
        attachmentName: selectedFile?.name,
        replies: []
      };

      const updatedGlobal = [newTicket, ...globalTickets];
      saveGlobalTickets(updatedGlobal);

      setSuccessTicketId(ticketId);
      setShowSuccessMessage(true);
      setMessage('');
      setOrderId('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setTimeout(() => setShowSuccessMessage(false), 6000);
    } catch (error) {
      console.error('Error submitting ticket:', error);
      alert('Failed to submit ticket. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Ticket Reply Send (User or Admin)
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;

    setIsSendingReply(true);
    const newReplyText = replyText.trim();
    const senderRole = isAdmin || viewMode === 'admin-panel' ? 'support' : 'user';

    try {
      await fetch('/api/reply-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: activeTicket.id,
          userEmail: activeTicket.userEmail || user?.email || 'customer@dzd.com',
          userName: activeTicket.userName || user?.fullName || 'Customer',
          message: newReplyText,
          sender: senderRole
        })
      });
    } catch (err) {
      console.warn('Reply email warning:', err);
    }

    const createdReply: ReplyItem = {
      id: `RPL-${Date.now()}`,
      sender: senderRole,
      text: newReplyText,
      createdAt: new Date().toISOString()
    };

    const newStatus = (senderRole === 'support' && updateStatus)
      ? updateStatus
      : activeTicket.status;

    const updatedTicket: TicketItem = {
      ...activeTicket,
      status: newStatus,
      replies: [...(activeTicket.replies || []), createdReply]
    };

    const updatedGlobalList = globalTickets.map(t => t.id === activeTicket.id ? updatedTicket : t);
    saveGlobalTickets(updatedGlobalList);
    setActiveTicket(updatedTicket);
    setReplyText('');
    setIsSendingReply(false);
  };

  const displayedTickets = (isAdmin && viewMode === 'admin-panel') ? globalTickets : tickets;

  return (
    <div className="animate-fade-in space-y-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20 pt-4">
      {/* Page Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-3">
          <Ticket className="text-[#f97316]" size={32} /> Support Tickets
        </h1>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-[9px] sm:text-[10px]">
          Submit a ticket to support@dzd-marketing.site & track answers
        </p>

        {/* Admin / User Toggle Tab */}
        <div className="flex justify-center pt-2 gap-2">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('my-tickets')}
              className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                viewMode === 'my-tickets'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              Submit Ticket
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdmin(true);
                setViewMode('admin-panel');
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                viewMode === 'admin-panel'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-orange-500 hover:text-orange-600'
              }`}
            >
              <ShieldCheck size={14} /> Admin Reply Inbox ({globalTickets.length})
            </button>
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {showSuccessMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-4 sm:p-5 rounded-2xl flex items-center justify-between gap-4 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle size={22} className="shrink-0 text-emerald-500" />
            <div>
              <p className="font-black text-xs sm:text-sm uppercase tracking-wide">Ticket #{successTicketId} Submitted Successfully!</p>
              <p className="text-[10px] sm:text-xs opacity-80 mt-0.5">Sent to support@dzd-marketing.site. Support team replies will appear below & in your inbox.</p>
            </div>
          </div>
          <button onClick={() => setShowSuccessMessage(false)} className="p-1 hover:opacity-70">
            <X size={18} />
          </button>
        </div>
      )}

      {/* ─── TICKET CREATION FORM CARD (MATCHING USER SCREENSHOT) ─────────── */}
      {viewMode === 'my-tickets' && (
        <div className="bg-white dark:bg-[#0f172a]/80 rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-white/10 shadow-xl space-y-6">
          <form onSubmit={handleCreateTicket} className="space-y-5">
            {/* Category Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Category
              </label>
              <div className="relative">
                <select
                  value={category}
                  onChange={handleCategoryChange}
                  className="w-full bg-[#f3f4f6] dark:bg-slate-900/80 border border-transparent dark:border-white/5 rounded-xl py-3.5 px-4 text-sm font-bold text-slate-900 dark:text-white appearance-none outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                >
                  <option value="Order Problem">Order Problem</option>
                  <option value="Payment Problem">Payment Problem</option>
                  <option value="Service complain 📢">Service complain 📢</option>
                  <option value="I have a suggestion ✨">I have a suggestion ✨</option>
                </select>
                <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Subcategory Dropdown (if available for selected Category) */}
            {subcategoryMap[category] && (
              <div className="space-y-1.5 animate-in fade-in duration-200">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  Subcategory
                </label>
                <div className="relative">
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="w-full bg-[#f3f4f6] dark:bg-slate-900/80 border border-transparent dark:border-white/5 rounded-xl py-3.5 px-4 text-sm font-bold text-slate-900 dark:text-white appearance-none outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                  >
                    {subcategoryMap[category].map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 dark:text-slate-300">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                      <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {/* Order ID Input Field */}
            {(category === 'Order Problem' || category === 'Payment Problem') && (
              <div className="space-y-1.5 animate-in fade-in duration-200">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  {category === 'Order Problem' ? 'Order ID' : 'Transaction ID / Payment Reference'}
                </label>
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder=""
                  className="w-full bg-[#f3f4f6] dark:bg-slate-900/80 border border-transparent dark:border-white/5 rounded-xl py-3.5 px-4 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                />
              </div>
            )}

            {/* Message Textarea */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Message
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                className="w-full bg-[#f3f4f6] dark:bg-slate-900/80 border border-transparent dark:border-white/5 rounded-xl p-4 text-sm font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none"
              />
            </div>

            {/* Attach Files */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-xs font-bold text-[#f97316] hover:text-orange-600 transition-colors"
                >
                  <Paperclip size={16} className="text-[#f97316]" />
                  <span>Attach files</span>
                </button>
                {selectedFile && (
                  <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-lg text-xs font-semibold">
                    <span className="truncate max-w-[180px]">{selectedFile.name}</span>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="hover:text-red-500 p-0.5"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Ticket Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#f97316] hover:bg-[#ea580c] text-white py-4 rounded-xl font-extrabold text-sm uppercase tracking-wide transition-all shadow-md shadow-orange-500/20 active:scale-[0.99] disabled:opacity-70 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader size={18} className="animate-spin" />
                  <span>Submitting ticket...</span>
                </>
              ) : (
                'Submit ticket'
              )}
            </button>
          </form>
        </div>
      )}

      {/* ─── SUBMITTED TICKETS HISTORY SECTION ───────────────────────────── */}
      <div className="bg-white dark:bg-[#0f172a]/80 p-6 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 font-mono">
            {viewMode === 'admin-panel' ? 'All System Tickets (Admin Inbox)' : 'Your Submitted Tickets'}
          </h3>
          <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
            {displayedTickets.length} Ticket{displayedTickets.length === 1 ? '' : 's'}
          </span>
        </div>

        {displayedTickets.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <Inbox size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-bold uppercase tracking-widest">No tickets found</p>
            <p className="text-[10px] text-slate-400">Fill out the form above to submit your support inquiry.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedTickets.map((t) => (
              <div 
                key={t.id}
                onClick={() => {
                  setActiveTicket(t);
                  setUpdateStatus(t.status);
                }}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 hover:border-orange-500/40 hover:bg-orange-500/5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-black text-xs text-orange-500">#{t.id}</span>
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">{t.category}</span>
                    {t.subcategory && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-200 dark:bg-white/10 px-2 py-0.5 rounded-md">
                        {t.subcategory}
                      </span>
                    )}
                    {t.userEmail && (
                      <span className="text-[9px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">
                        {t.userEmail}
                      </span>
                    )}
                    {t.replies && t.replies.length > 0 && (
                      <span className="text-[9px] font-black text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <MessageSquare size={10} /> {t.replies.length} Answer{t.replies.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  {t.orderId && (
                    <p className="text-[11px] font-bold text-slate-500">Order ID: <span className="font-mono text-slate-700 dark:text-slate-300">{t.orderId}</span></p>
                  )}
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">{t.description}</p>
                  {t.attachmentName && (
                    <p className="text-[10px] font-bold text-orange-500 flex items-center gap-1 mt-1">
                      <Paperclip size={12} /> {t.attachmentName}
                    </p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/60 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full border ${statusColors[t.status] || 'text-slate-500 bg-slate-100 border-slate-200'}`}>
                      {t.status}
                    </span>
                    <ChevronRight size={16} className="text-slate-400 group-hover:text-orange-500 transition-colors" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-400">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── TICKET DETAILS & REPLY THREAD MODAL ─────────────────────────── */}
      {activeTicket && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0f172a] rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50 dark:bg-white/5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-orange-500">#{activeTicket.id}</span>
                  <span className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full border ${statusColors[activeTicket.status]}`}>
                    {activeTicket.status}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {activeTicket.category} {activeTicket.subcategory ? `— ${activeTicket.subcategory}` : ''}
                </h3>
              </div>
              <button 
                onClick={() => setActiveTicket(null)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} className="dark:text-white" />
              </button>
            </div>

            {/* Modal Body - Conversation Thread */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {/* Original Issue Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-orange-500" />
                    <span className="text-xs font-black text-slate-900 dark:text-white">{activeTicket.userName || 'User'}</span>
                    <span className="text-[10px] text-slate-400">({activeTicket.userEmail})</span>
                  </div>
                  <span className="text-[9px] font-bold text-slate-400">{new Date(activeTicket.createdAt).toLocaleString()}</span>
                </div>
                {activeTicket.orderId && (
                  <p className="text-xs font-bold text-slate-500 mb-2">Order ID: <span className="font-mono text-slate-700 dark:text-slate-300">{activeTicket.orderId}</span></p>
                )}
                <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">{activeTicket.description}</p>
                {activeTicket.attachmentName && (
                  <p className="text-[10px] font-bold text-orange-500 flex items-center gap-1 mt-3 pt-2 border-t border-slate-200/50 dark:border-white/5">
                    <Paperclip size={12} /> {activeTicket.attachmentName}
                  </p>
                )}
              </div>

              {/* Replies Thread */}
              {activeTicket.replies && activeTicket.replies.length > 0 ? (
                activeTicket.replies.map((reply) => (
                  <div 
                    key={reply.id}
                    className={`p-4 rounded-2xl border ${
                      reply.sender === 'support'
                        ? 'bg-blue-500/10 border-blue-500/20 text-slate-900 dark:text-white ml-4'
                        : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5 mr-4'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        {reply.sender === 'support' ? (
                          <>
                            <ShieldCheck size={16} className="text-blue-500" />
                            <span className="text-xs font-black text-blue-600 dark:text-blue-400">DZD Support Team</span>
                          </>
                        ) : (
                          <>
                            <User size={14} className="text-orange-500" />
                            <span className="text-xs font-black text-slate-900 dark:text-white">{activeTicket.userName || 'User'}</span>
                          </>
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-400">{new Date(reply.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">{reply.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-400 text-xs font-semibold">
                  No replies yet. Type an answer below to reply to this customer.
                </div>
              )}
            </div>

            {/* Modal Footer - Reply Form */}
            <div className="p-4 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/5 space-y-3">
              {isAdmin && (
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <span>Status:</span>
                  <select
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-3 py-1 rounded-lg text-xs font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              )}

              <form onSubmit={handleSendReply} className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={isAdmin || viewMode === 'admin-panel' ? "Reply as DZD Support Team (sends email to customer)..." : "Type a follow-up reply..."}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
                <button
                  type="submit"
                  disabled={isSendingReply || !replyText.trim()}
                  className="bg-[#f97316] hover:bg-[#ea580c] text-white px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {isSendingReply ? <Loader size={14} className="animate-spin" /> : <Send size={14} />}
                  <span>{isAdmin || viewMode === 'admin-panel' ? 'Send Answer' : 'Reply'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
