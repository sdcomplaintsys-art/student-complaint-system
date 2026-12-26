'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Ticket, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { MessageSquare, ChevronRight, Lock } from 'lucide-react';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('student_user');
    if (stored) {
      const user: User = JSON.parse(stored);
      fetchActiveTickets(user.id);
    }
  }, []);

  const fetchActiveTickets = async (studentId: string) => {
    const { data } = await supabase
      .from('tickets')
      .select('*')
      .eq('student_id', studentId)
      .in('status', ['pending', 'ongoing'])
      .order('created_at', { ascending: false });

    if (data) setTickets(data);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Cabashooyinka Socda</h2>
        <p className="text-xs text-slate-500">Cabashooyinka weli furan ee jawaabta laga sugayo</p>
      </div>

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm">Waa la soo rarayaa...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-sm">
          <MessageSquare className="w-10 h-10 text-emerald-200 mx-auto mb-2" />
          <p className="text-slate-600 font-medium text-sm">Ma jiraan cabashooyin hadda kuu furan.</p>
          <Link
            href="/new-ticket"
            className="inline-block mt-3 text-xs font-semibold text-emerald-600 hover:underline"
          >
            + Gudbi cabasho cusub
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/my-tickets/${ticket.id}`}
              className="block bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm hover:border-emerald-300 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {ticket.category}
                    </span>
                    {ticket.secret_code && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Lock className="w-3 h-3" />
                        {ticket.secret_code}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm line-clamp-1">
                    {ticket.title}
                  </h3>
                  <p className="text-[11px] text-slate-400">{formatDate(ticket.created_at)}</p>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <StatusBadge status={ticket.status} />
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}