'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Message, Ticket, TicketStatus, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { Send, Lock, ShieldCheck, MessageSquare } from 'lucide-react';

type TabType = 'all' | 'exams' | 'finance' | 'general';

export default function AdminComplaintsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [allowedTabs, setAllowedTabs] = useState<TabType[]>(['all', 'exams', 'finance', 'general']);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reply, setReply] = useState('');
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('admin_user');
    const admin: User | null = stored ? JSON.parse(stored) : null;
    setAdminUser(admin);

    // Habee Tabs-ka ku xiran awoodda Admin-ka
    if (!admin?.department_access || admin.department_access === 'all') {
      setAllowedTabs(['all', 'exams', 'finance', 'general']);
      setActiveTab('all');
    } else {
      const depts = admin.department_access.split(',') as ('exams' | 'finance' | 'general')[];
      if (depts.length === 1) {
        setAllowedTabs([depts[0]]);
        setActiveTab(depts[0]);
      } else {
        setAllowedTabs(['all', ...depts]);
        setActiveTab('all');
      }
    }

    fetchActiveTickets(admin);
  }, []);

  const fetchActiveTickets = async (admin: User | null) => {
    let query = supabase
      .from('tickets')
      .select('*, users(full_name, identifier)')
      .in('status', ['pending', 'ongoing'])
      .order('created_at', { ascending: false });

    if (admin?.department_access && admin.department_access !== 'all') {
      const allowedCategories = admin.department_access.split(',');
      query = query.in('category', allowedCategories);
    }

    const { data } = await query;
    if (data) setTickets(data);
    setLoading(false);
  };

  const selectTicket = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true });

    if (data) setMessages(data);
  };

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!selectedTicket) return;
    const { error } = await supabase
      .from('tickets')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', selectedTicket.id);

    if (!error) {
      if (newStatus === 'resolved' || newStatus === 'rejected') {
        setTickets((prev) => prev.filter((t) => t.id !== selectedTicket.id));
        setSelectedTicket(null);
      } else {
        setSelectedTicket({ ...selectedTicket, status: newStatus });
        setTickets((prev) =>
          prev.map((t) => (t.id === selectedTicket.id ? { ...t, status: newStatus } : t))
        );
      }
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || !selectedTicket || !adminUser) return;

    const { data, error } = await supabase
      .from('messages')
      .insert({
        ticket_id: selectedTicket.id,
        sender_id: adminUser.id,
        sender_role: 'admin',
        message_text: reply.trim(),
      })
      .select()
      .single();

    if (!error && data) {
      setMessages((prev) => [...prev, data]);
      setReply('');
      if (selectedTicket.status === 'pending') {
        handleStatusChange('ongoing');
      }
    }
  };

  const filteredTickets =
    activeTab === 'all' ? tickets : tickets.filter((t) => t.category === activeTab);

  return (
    <div className="space-y-5 h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Complaints Management</h2>
          <p className="text-sm text-slate-500">Ka jawaab oo xalli cabashooyinka ardayda</p>
        </div>

        {/* Dynamic Tabs */}
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          {allowedTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setSelectedTicket(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition ${
                activeTab === tab
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Split Screen */}
      <div className="flex-1 grid grid-cols-12 gap-5 min-h-0">
        <div className="col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-y-auto divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Waa la soo rarayaa...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              Wax cabasho ah kuma jiraan qaybtan.
            </div>
          ) : (
            filteredTickets.map((t) => {
              const isSelected = selectedTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => selectTicket(t)}
                  className={`w-full text-left p-4 transition hover:bg-emerald-50/40 ${
                    isSelected ? 'bg-emerald-50 border-l-4 border-emerald-600' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {t.category}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm truncate">{t.title}</h4>
                  <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
                    {t.category === 'general' && t.is_anonymous ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Lock className="w-3 h-3" /> Anonymous • {t.secret_code}
                      </span>
                    ) : t.category === 'general' ? (
                      <span>
                        {t.optional_name || 'Arday'} ({t.secret_code})
                      </span>
                    ) : (
                      <span>
                        {t.users?.full_name} • {t.users?.identifier}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">{formatDate(t.created_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
              <MessageSquare className="w-12 h-12 text-slate-200 mb-2" />
              <p className="text-sm font-medium">Dooro cabasho dhinaca bidix si aad u aragto</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-800">{selectedTicket.title}</h3>
                  {selectedTicket.category === 'general' ? (
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-600 flex-wrap">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" /> {selectedTicket.secret_code}
                      </span>
                      <span>
                        Fasalka: <strong>{selectedTicket.class_name}</strong>
                      </span>
                      <span>
                        Ardayga:{' '}
                        <strong>
                          {selectedTicket.is_anonymous
                            ? 'Qarsoon (Anonymous)'
                            : `${selectedTicket.optional_name || ''} ${selectedTicket.optional_student_id || ''}`}
                        </strong>
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ardayga: <strong>{selectedTicket.users?.full_name}</strong> (
                      {selectedTicket.users?.identifier})
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleStatusChange('ongoing')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-100 text-teal-800 hover:bg-teal-200 transition"
                  >
                    Ongoing
                  </button>
                  <button
                    onClick={() => handleStatusChange('resolved')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => handleStatusChange('rejected')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-100 text-rose-800 hover:bg-rose-200 transition"
                  >
                    Reject
                  </button>
                </div>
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
                            ? 'Maamulka (Adiga)'
                            : selectedTicket.is_anonymous
                            ? 'Arday Qarsoon'
                            : selectedTicket.users?.full_name || 'Ardayga'}
                        </p>
                        <p className="whitespace-pre-wrap">{m.message_text}</p>
                        <p
                          className={`text-[10px] mt-1 text-right ${
                            isAdmin ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          {formatDate(m.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="p-3 border-t border-slate-100 bg-white flex gap-2"
              >
                <input
                  type="text"
                  placeholder="U qor jawaab ardayga..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={!reply.trim()}
                  className="px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm flex items-center gap-2 disabled:opacity-50 transition"
                >
                  <Send className="w-4 h-4" /> Dir
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}