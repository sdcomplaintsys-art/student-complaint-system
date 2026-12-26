'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Ticket, User } from '@/types';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/shared/StatusBadge';
import { Clock, Loader2, CheckCircle2, XCircle, ArrowRight, Lock } from 'lucide-react';

export default function AdminDashboardPage() {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ pending: 0, ongoing: 0, resolved: 0, rejected: 0 });
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('admin_user');
    const admin: User | null = stored ? JSON.parse(stored) : null;
    setAdminUser(admin);
    fetchDashboardData(admin);
  }, []);

  const fetchDashboardData = async (admin: User | null) => {
    let query = supabase
      .from('tickets')
      .select('*, users(full_name, identifier)')
      .eq('hidden_by_admin', false)
      .order('created_at', { ascending: false });

    if (admin?.department_access && admin.department_access !== 'all') {
      const allowedCategories = admin.department_access.split(',');
      query = query.in('category', allowedCategories);
    }

    const { data } = await query;

    if (data) {
      setStats({
        pending: data.filter((t) => t.status === 'pending').length,
        ongoing: data.filter((t) => t.status === 'ongoing').length,
        resolved: data.filter((t) => t.status === 'resolved').length,
        rejected: data.filter((t) => t.status === 'rejected').length,
      });
      setRecentTickets(data.slice(0, 6));
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Admin Dashboard</h2>
          <p className="text-sm text-slate-500">
            Ku soo dhawoow, <strong>{adminUser?.full_name}</strong>
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
          Access: {adminUser?.department_access || 'all'}
        </span>
      </div>

      {/* 4 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-amber-600">Pending</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-slate-800 mt-2">{stats.pending}</p>
          <p className="text-xs text-slate-400 mt-1">Cabashooyinka cusub</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-teal-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-teal-600">Ongoing</span>
            <Loader2 className="w-5 h-5 text-teal-500" />
          </div>
          <p className="text-3xl font-bold text-slate-800 mt-2">{stats.ongoing}</p>
          <p className="text-xs text-slate-400 mt-1">Kuwa gacanta lagu hayo</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-emerald-600">Resolved</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-slate-800 mt-2">{stats.resolved}</p>
          <p className="text-xs text-slate-400 mt-1">Inta la xalliyay</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-rose-600">Rejected</span>
            <XCircle className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-3xl font-bold text-slate-800 mt-2">{stats.rejected}</p>
          <p className="text-xs text-slate-400 mt-1">Inta la diiday</p>
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Cabashooyinkii Ugu Dambeeyay</h3>
          <Link
            href="/admin/complaints"
            className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
          >
            Eeg Dhammaan <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-sm">Waa la soo rarayaa...</div>
        ) : recentTickets.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            Wax cabasho ah kuma jiraan qaybahaaga.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Ardayga / Aqoonsiga</th>
                <th className="px-5 py-3">Cinwaanka</th>
                <th className="px-5 py-3">Qaybta</th>
                <th className="px-5 py-3">Xaaladda</th>
                <th className="px-5 py-3">Taariikhda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-medium text-slate-700">
                    {t.category === 'general' && t.is_anonymous ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Lock className="w-3.5 h-3.5" /> Anonymous ({t.secret_code})
                      </span>
                    ) : t.category === 'general' ? (
                      <span>{t.optional_name || t.secret_code}</span>
                    ) : (
                      <span>
                        {t.users?.full_name} ({t.users?.identifier})
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-800 font-medium">{t.title}</td>
                  <td className="px-5 py-3.5 uppercase text-xs font-bold text-slate-500">
                    {t.category}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{formatDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}