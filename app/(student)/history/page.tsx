'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Ticket, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { History as HistoryIcon, ArrowLeft, Lock, Trash2 } from 'lucide-react';

export default function TicketHistoryPage() {
  const [user, setUser] = useState<User | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('student_user');
    if (stored) {
      const parsed: User = JSON.parse(stored);
      setUser(parsed);
      fetchHistory(parsed.id);
    }
  }, []);

  const fetchHistory = async (studentId: string) => {
    const { data } = await supabase
      .from('tickets')
      .select('*')
      .eq('student_id', studentId)
      .eq('hidden_by_student', false)
      .in('status', ['resolved', 'rejected'])
      .order('created_at', { ascending: false });

    if (data) setTickets(data);
    setLoading(false);
  };

  const openHistoryChat = async (ticket: Ticket) => {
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
    if (!confirm('Ma hubtaa inaad tirtirto cabashadan?')) return;

    const target = tickets.find((t) => t.id === ticketId);
    let error = null;

    if (target?.hidden_by_admin) {
      // Labada dhinacba way tirtireen -> Ka saar Database-ka
      const res = await supabase.from('tickets').delete().eq('id', ticketId);
      error = res.error;
    } else {
      // Kaliya ka qari dhinaca Ardayga
      const res = await supabase
        .from('tickets')
        .update({ hidden_by_student: true })
        .eq('id', ticketId);
      error = res.error;
    }

    if (!error) {
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (selectedTicket?.id === ticketId) setSelectedTicket(null);
    }
  };

  const handleBulkDelete = async (period: 'week' | 'month' | 'year' | 'all') => {
    if (!user) return;
    const labels = {
      week: 'ka duqowday 1 Toddobaad',
      month: 'ka duqowday 1 Bil',
      year: 'ka duqowday 1 Sano',
      all: 'oo dhan',
    };
    if (!confirm(`Ma hubtaa inaad tirtirto history-ga ${labels[period]}?`)) return;

    const cutoff = new Date();
    if (period === 'week') cutoff.setDate(cutoff.getDate() - 7);
    if (period === 'month') cutoff.setMonth(cutoff.getMonth() - 1);
    if (period === 'year') cutoff.setFullYear(cutoff.getFullYear() - 1);
    const cutoffIso = cutoff.toISOString();

    // 1. Kuwa Admin-ku horay u tirtiray -> Ka saar Database-ka
    let delQuery = supabase
      .from('tickets')
      .delete()
      .eq('student_id', user.id)
      .eq('hidden_by_admin', true)
      .in('status', ['resolved', 'rejected']);
    if (period !== 'all') delQuery = delQuery.lt('created_at', cutoffIso);
    await delQuery;

    // 2. Kuwa Admin-ku weli haysto -> Kaliya ka qari dhinaca Ardayga
    let updQuery = supabase
      .from('tickets')
      .update({ hidden_by_student: true })
      .eq('student_id', user.id)
      .eq('hidden_by_admin', false)
      .in('status', ['resolved', 'rejected']);
    if (period !== 'all') updQuery = updQuery.lt('created_at', cutoffIso);
    await updQuery;

    fetchHistory(user.id);
  };

  if (selectedTicket) {
    return (
      <div className="space-y-3">
        <button
          onClick={() => setSelectedTicket(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600"
        >
          <ArrowLeft className="w-4 h-4" /> Ku laabo History-ga
        </button>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] uppercase font-bold text-slate-400">
              {selectedTicket.category}
            </span>
            <StatusBadge status={selectedTicket.status} />
          </div>
          <h3 className="font-bold text-slate-800 text-sm">{selectedTicket.title}</h3>
          {selectedTicket.secret_code && (
            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
              <Lock className="w-3 h-3" /> {selectedTicket.secret_code}
            </span>
          )}
        </div>

        <div className="space-y-3 pt-1">
          {messages.map((msg) => {
            const isMe = msg.sender_role === 'student';
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    isMe
                      ? 'bg-emerald-600 text-white rounded-br-none'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                  }`}
                >
                  <p className="text-[10px] font-semibold opacity-75 mb-0.5">
                    {isMe ? 'Adiga' : 'Maamulka'}
                  </p>
                  <p className="whitespace-pre-wrap">{msg.message_text}</p>
                  <p
                    className={`text-[10px] mt-1 text-right ${
                      isMe ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {formatDate(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Ticket History</h2>
        <p className="text-xs text-slate-500">Cabashooyinkii hore ee la xalliyay ama la diiday</p>
      </div>

      {tickets.length > 0 && (
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <p className="text-[11px] font-bold text-slate-600">Nadiifi History-ga (Delete):</p>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              onClick={() => handleBulkDelete('week')}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
            >
              1 Week+
            </button>
            <button
              onClick={() => handleBulkDelete('month')}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
            >
              1 Month+
            </button>
            <button
              onClick={() => handleBulkDelete('year')}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition"
            >
              1 Year+
            </button>
            <button
              onClick={() => handleBulkDelete('all')}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
            >
              Dhammaan
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm">Waa la soo rarayaa...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-sm">
          <HistoryIcon className="w-10 h-10 text-slate-200 mx-auto mb-2" />
          <p className="text-slate-500 text-sm">Weli ma lihid cabashooyin hore oo xirmay.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              onClick={() => openHistoryChat(ticket)}
              className="w-full text-left p-4 hover:bg-emerald-50/50 transition flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 text-sm truncate">{ticket.title}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {ticket.category.toUpperCase()} • {formatDate(ticket.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge status={ticket.status} />
                <button
                  onClick={(e) => handleDeleteOne(e, ticket.id)}
                  title="Tirtir"
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}