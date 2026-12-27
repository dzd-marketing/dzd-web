import React, { useState, useEffect } from 'react';
import {
  History, Receipt, DollarSign, TrendingDown, Clock, Calendar,
  X, AlertCircle, Loader2, ArrowRight, CheckCircle2, Search,
  Filter, Download, ChevronLeft, ChevronRight, User, Globe, Link2
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL;
const DEFAULT_AVATAR = 'https://res.cloudinary.com/dbn1nlna6/image/upload/v1779656836/man_xkxvar.png';

export default function RefundHistoryPage({ user }) {
  const [refunds, setRefunds] = useState([]);
  const [totalRefunded, setTotalRefunded] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedStatus, setSelectedStatus] = useState('all');

  useEffect(() => {
    if (user?.uid) {
      fetchRefundHistory();
    }
  }, [user]);

  const fetchRefundHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please sign in again');
      const response = await fetch(`${API_BASE_URL}/orders/user/${user.uid}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch refund history');
      const data = await response.json();
      
      if (Array.isArray(data)) {
        const refundedOrders = data.filter(order => parseFloat(order.refunded_amount || 0) > 0);
        
        const mappedRefunds = refundedOrders.map(order => ({
          order_id: order.order_id,
          status: order.status,
          refund_processed_at: order.updated_at,
          service_name: order.service_name,
          original_charge: order.charge,
          order_date: order.created_at,
          amount: order.refunded_amount
        }));

        mappedRefunds.sort((a, b) => new Date(b.refund_processed_at).getTime() - new Date(a.refund_processed_at).getTime());

        const totalRefunded = mappedRefunds.reduce((sum, r) => sum + parseFloat(r.amount), 0);

        setRefunds(mappedRefunds);
        setTotalRefunded(totalRefunded);
      } else {
        setError('Failed to load refund history');
      }
    } catch (err) {
      console.error('Error fetching refunds:', err);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  };

  const formatShortDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  };

  const truncateServiceName = (text, maxLength = 70) => {
    if (!text) return 'N/A';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  // Filter refunds based on search and status
  const filteredRefunds = refunds.filter(refund => {
    const matchesSearch = 
      refund.order_id.toString().includes(searchTerm) ||
      refund.service_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || refund.status.toLowerCase() === selectedStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredRefunds.length / itemsPerPage);
  const paginatedRefunds = filteredRefunds.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-slate-500 dark:text-slate-400 font-medium">Loading refund history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in pb-12">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 dark:from-emerald-900 dark:to-teal-800 rounded-3xl p-8 mb-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <History size={32} className="text-white/80" />
            <h1 className="text-3xl font-black text-white tracking-tighter">
              Refund History
            </h1>
          </div>
          <p className="text-emerald-100 font-medium">
            Track and monitor all your refunded transactions
          </p>
        </div>
      </div>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* ── Left Sidebar ──────────────────────────────────────────────── */}
          <div className="lg:col-span-4">
            {/* Profile Summary Card */}
            <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 p-0.5 mb-4">
                  <div className="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={DEFAULT_AVATAR}
                      alt={user?.fullName || user?.username}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target;
                        target.src = DEFAULT_AVATAR;
                      }}
                    />
                  </div>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {user?.fullName || user?.username}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  @{user?.username}
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-white/5">
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Total Refunded
                    </span>
                    <span className="text-lg font-black text-emerald-600">
                      LKR {totalRefunded.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Total Refunds
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-white">
                      {refunds.length}
                    </span>
                  </div>
                  
                </div>
              </div>
            </div>

            {/* Stats Card */}
            <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6 mt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                  <TrendingDown size={20} className="text-emerald-500" />
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Statistics</h3>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                  <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">AVERAGE REFUND</p>
                  <p className="text-xl font-black text-emerald-600">
                    LKR {(totalRefunded / (refunds.length || 1)).toFixed(2)}
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 dark:bg-[#0a1121] rounded-xl border border-slate-200 dark:border-white/5">
                  <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">LARGEST REFUND</p>
                  <p className="text-xl font-black text-emerald-600">
                    LKR {refunds.length > 0 ? Math.max(...refunds.map(r => parseFloat(r.amount))).toFixed(2) : '0.00'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right Side - Refunds List ────────────────────────────────── */}
          <div className="lg:col-span-8">
            <div className="space-y-6">
              
              {/* Filters Bar */}
              <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Search */}
                  <div className="flex-1 relative">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search by Order ID or Service..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full h-11 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl pl-11 pr-4 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
                    />
                  </div>
                  
                  {/* Filter by Status */}
                  <select
                    value={selectedStatus}
                    onChange={(e) => {
                      setSelectedStatus(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-11 px-4 bg-slate-50 dark:bg-[#0a1121] border border-slate-200 dark:border-white/5 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-500 outline-none"
                  >
                    <option value="all">All Status</option>
                    <option value="canceled">Canceled</option>
                    <option value="refunded">Refunded</option>
                    <option value="pending">Pending</option>
                  </select>
                  
                  {/* Refresh Button */}
                  <button
                    onClick={fetchRefundHistory}
                    className="h-11 px-5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all"
                  >
                    <Loader2 size={14} className={loading ? 'animate-spin' : ''} />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Results Count */}
              <div className="flex justify-between items-center">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Showing {paginatedRefunds.length} of {filteredRefunds.length} refunds
                </p>
                {filteredRefunds.length > 0 && (
                  <button className="text-[9px] font-bold text-emerald-500 hover:text-emerald-600 flex items-center gap-1">
                    <Download size={12} /> Export
                  </button>
                )}
              </div>

              {/* Error State */}
              {error && (
                <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
                  <AlertCircle size={32} className="mx-auto text-red-500 mb-2" />
                  <p className="text-red-500 font-medium">{error}</p>
                  <button 
                    onClick={fetchRefundHistory}
                    className="mt-3 px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-black"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Empty State */}
              {!error && filteredRefunds.length === 0 && !loading && (
                <div className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-12 text-center">
                  <div className="w-20 h-20 mx-auto bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-4">
                    <Receipt size={32} className="text-slate-400" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">No Refunds Found</h3>
                  <p className="text-sm text-slate-500">
                    {searchTerm ? 'Try adjusting your search or filters' : 'You haven\'t received any refunds yet'}
                  </p>
                </div>
              )}

              {/* Refunds List */}
              {!error && paginatedRefunds.length > 0 && (
                <div className="space-y-3">
                  {paginatedRefunds.map((refund, idx) => (
                    <div 
                      key={idx}
                      className="bg-white dark:bg-[#0f172a]/40 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg p-6 hover:shadow-xl transition-all duration-200"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Left Side */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                              <Receipt size={18} className="text-emerald-500" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-lg font-black text-slate-900 dark:text-white">
                                  Order #{refund.order_id}
                                </p>
                                <span className="text-[8px] font-black px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                                  {refund.status}
                                </span>
                              </div>
                              <p className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                                <Calendar size={10} />
                                {formatDate(refund.refund_processed_at)}
                              </p>
                            </div>
                          </div>
                          
                          <div className="ml-13 pl-1 mt-2">
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                              {truncateServiceName(refund.service_name, 90)}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-[9px] text-slate-400">
                              <span>Original: LKR {parseFloat(refund.original_charge).toFixed(2)}</span>
                              <span>•</span>
                              <span>Order Date: {formatShortDate(refund.order_date)}</span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Right Side - Amount */}
                        <div className="text-left md:text-right">
                          <p className="text-2xl font-black text-emerald-600">
                            LKR {parseFloat(refund.amount).toFixed(2)}
                          </p>
                          <p className="text-[9px] text-slate-400">
                            Refunded: {((parseFloat(refund.amount) / parseFloat(refund.original_charge)) * 100).toFixed(0)}% of total
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-slate-100 dark:bg-white/5 rounded-xl text-xs font-black disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-white/10 transition-all"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-black">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-slate-100 dark:bg-white/5 rounded-xl text-xs font-black disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-white/10 transition-all"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
