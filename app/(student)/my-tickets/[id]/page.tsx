'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Message, Ticket, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { ArrowLeft, Send, Lock } from 'lucide-react';

export default function TicketChatPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('student_user');
    if (stored) setUser(JSON.parse(stored));
    if (id) fetchTicketAndMessages();
  }, [id]);

  const fetchTicketAndMessages = async () => {
    const { data: ticketData } = await supabase
      .from('tickets')
      .select('*')
      .eq('id', id)
      .single();

    if (ticketData) setTicket(ticketData);

    const { data: msgData } = await supabase
      .from('messages')
      .select('*')
      .eq('ticket_id', id)
      .order('created_at', { ascending: true });

    if (msgData) setMessages(msgData);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !ticket) return;
    setSending(true);

    const { data, error } = await supabase
      .from('messages')
      .insert({
        ticket_id: ticket.id,
        sender_id: user.id,
        sender_role: 'student',
        message_text: newMessage.trim(),
      })
      .select()
      .single();

    if (!error && data) {
      setMessages((prev) => [...prev, data]);
      setNewMessage('');
    }
    setSending(false);
  };

  if (!ticket) {
    return <div className="text-center py-10 text-slate-400 text-sm">Waa la soo rarayaa...</div>;
  }

  const isClosed = ticket.status === 'resolved' || ticket.status === 'rejected';

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)]">
      {/* Header-ka Ticket-ka */}
      <div className="bg-white rounded-2xl p-3.5 border border-emerald-100 shadow-sm mb-3 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="w-4 h-4" /> Dib u noqo
          </button>
          <StatusBadge status={ticket.status} />
        </div>
        <h2 className="font-bold text-slate-800 text-sm">{ticket.title}</h2>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className="text-[11px] uppercase font-semibold text-slate-500">
            {ticket.category}
          </span>
          {ticket.secret_code && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Lock className="w-3 h-3" /> {ticket.secret_code}
            </span>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-2">
        {messages.map((msg) => {
          const isMe = msg.sender_role === 'student';
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                  isMe
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-none'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                }`}
              >
                <p className="text-[10px] font-semibold opacity-75 mb-0.5">
                  {isMe ? 'Adiga' : 'Maamulka (Admin)'}
                </p>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.message_text}</p>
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

      {/* Fariin Dirista */}
      {isClosed ? (
        <div className="bg-slate-100 text-slate-500 text-xs text-center py-3 rounded-xl font-medium mt-2">
          Cabashadan waa la xiray ({ticket.status}).
        </div>
      ) : (
        <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 shrink-0">
          <input
            type="text"
            placeholder="Qor fariin..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}