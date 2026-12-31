'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Ticket, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { Search, History as HistoryIcon, Lock, Trash2 } from 'lucide-react';

export default function AdminHistoryPage() {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('admin_user');
    const admin: User | null = stored ? JSON.parse(stored) : null;
    setAdminUser(admin);
    fetchHistory(admin);
  }, []);

  const fetchHistory = async (admin: User | null) => {
    let query = supabase
      .from('tickets')
      .select('*, users(full_name, identifier)')
      .eq('hidden_by_admin', false)
      .in('status', ['resolved', 'rejected'])
      .order('updated_at', { ascending: false });

    if (admin?.department_access && admin.department_access !== 'all') {
      const allowedCategories = admin.department_access.split(',');
      query = query.in('category', allowedCategories);
    }

    const { data } = await query;
    if (data) setTickets(data);
    setLoading(false);
  };

  const openChat = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true });

    if (data) setMessages(data);
  };

  const handleDeleteOne = async (e: React.MouseEvent, ticketId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this complaint?')) return;

    const target = tickets.find((t) => t.id === ticketId);
    let error = null;

    if (target?.hidden_by_student) {
      // Both sides have deleted it -> Remove it from the database
      const res = await supabase.from('tickets').delete().eq('id', ticketId);
      error = res.error;
    } else {
      // Hide it only from the admin side
      const res = await supabase
        .from('tickets')
        .update({ hidden_by_admin: true })
        .eq('id', ticketId);
      error = res.error;
    }

    if (!error) {
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (selectedTicket?.id === ticketId) setSelectedTicket(null);
    }
  };

  const handleBulkDelete = async (period: 'week' | 'month' | 'year' | 'all') => {
    const labels = {
      week: 'older than 1 week',
      month: 'older than 1 month',
      year: 'older than 1 year',
      all: 'all',
    };
    if (!confirm(`Are you sure you want to delete ${labels[period]} history?`)) return;

    const cutoff = new Date();
    if (period === 'week') cutoff.setDate(cutoff.getDate() - 7);
    if (period === 'month') cutoff.setMonth(cutoff.getMonth() - 1);
    if (period === 'year') cutoff.setFullYear(cutoff.getFullYear() - 1);
    const cutoffIso = cutoff.toISOString();

    const allowedCategories =
      adminUser?.department_access && adminUser.department_access !== 'all'
        ? adminUser.department_access.split(',')
        : null;

    // 1. Complaints already deleted by students -> Remove from the database
    let delQuery = supabase
      .from('tickets')
      .delete()
      .eq('hidden_by_student', true)
      .in('status', ['resolved', 'rejected']);
    if (allowedCategories) delQuery = delQuery.in('category', allowedCategories);
    if (period !== 'all') delQuery = delQuery.lt('created_at', cutoffIso);
    await delQuery;

    // 2. Complaints still kept by students -> Hide them only from the admin side
    let updQuery = supabase
      .from('tickets')
      .update({ hidden_by_admin: true })
      .eq('hidden_by_student', false)
      .in('status', ['resolved', 'rejected']);
    if (allowedCategories) updQuery = updQuery.in('category', allowedCategories);
    if (period !== 'all') updQuery = updQuery.lt('created_at', cutoffIso);
    await updQuery;

    setSelectedTicket(null);
    fetchHistory(adminUser);
  };

  const filtered = tickets.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      (t.secret_code && t.secret_code.toLowerCase().includes(q)) ||
      (!t.is_anonymous && t.users?.identifier.toLowerCase().includes(q)) ||
      (!t.is_anonymous && t.users?.full_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4 h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex items-center justify-between gap-4 shrink-0 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Ticket History</h2>
          <p className="text-sm text-slate-500">Previous complaints that have been resolved or rejected</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {tickets.length > 0 && (
            <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-500 px-2">Delete:</span>
              <button
                onClick={() => handleBulkDelete('week')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
              >
                1 Week+
              </button>
              <button
                onClick={() => handleBulkDelete('month')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
              >
                1 Month+
              </button>
              <button
                onClick={() => handleBulkDelete('year')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
              >
                1 Year+
              </button>
              <button
                onClick={() => handleBulkDelete('all')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
              >
                Delete All
              </button>
            </div>
          )}

          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ID, Secret Code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 gap-5 min-h-0">
        <div className="col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-y-auto divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No history found.</div>
          ) : (
            filtered.map((t) => (
              <div
                key={t.id}
                onClick={() => openChat(t)}
                className={`w-full text-left p-4 transition hover:bg-slate-50 cursor-pointer flex items-start justify-between gap-2 ${
                  selectedTicket?.id === t.id ? 'bg-emerald-50 border-l-4 border-emerald-600' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      {t.category}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm truncate">{t.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.category === 'general' && t.is_anonymous ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Lock className="w-3 h-3" /> Anonymous ({t.secret_code})
                      </span>
                    ) : (
                      <span>
                        {t.users?.full_name} ({t.users?.identifier})
                      </span>
                    )}
                  </p>
                </div>

                <button
                  onClick={(e) => handleDeleteOne(e, t.id)}
                  title="Delete"
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <HistoryIcon className="w-12 h-12 text-slate-200 mb-2" />
              <p className="text-sm">Select a complaint to read the previous conversation</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">{selectedTicket.title}</h3>
                  <p className="text-xs text-slate-500">{formatDate(selectedTicket.created_at)}</p>
                </div>
                <StatusBadge status={selectedTicket.status} />
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
                {messages.map((m) => {
                  const isAdmin = m.sender_role === 'admin';
                  return (
                    <div key={m.id} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          isAdmin
                            ? 'bg-emerald-600 text-white rounded-br-none'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                        }`}
                      >
                        <p className="text-[10px] font-semibold opacity-75 mb-0.5">
                          {isAdmin
                            ? 'Admin'
                            : selectedTicket.is_anonymous
                            ? 'Anonymous Student'
                            : selectedTicket.users?.full_name}
                        </p>
                        <p className="whitespace-pre-wrap">{m.message_text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}