'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { User } from '@/types';
import { PlusCircle, Clock, CheckCircle2, XCircle, Loader2, AlertTriangle } from 'lucide-react';

export default function StudentDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ pending: 0, ongoing: 0, resolved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('student_user');
    if (stored) {
      const parsedUser: User = JSON.parse(stored);
      setUser(parsedUser);
      fetchStats(parsedUser.id);
    }
  }, []);

  const fetchStats = async (studentId: string) => {
    const { data } = await supabase
      .from('tickets')
      .select('status')
      .eq('student_id', studentId)
      .eq('hidden_by_student', false);

    if (data) {
      setStats({
        pending: data.filter((t) => t.status === 'pending').length,
        ongoing: data.filter((t) => t.status === 'ongoing').length,
        resolved: data.filter((t) => t.status === 'resolved').length,
        rejected: data.filter((t) => t.status === 'rejected').length,
      });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      {/* Welcome Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-100">
        <p className="text-xs font-medium text-teal-600 uppercase tracking-wider">Ku soo dhawoow</p>
        <h2 className="text-xl font-bold text-slate-800 mt-0.5">{user?.full_name}</h2>
        <span className="inline-block mt-2 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200">
          ID: {user?.identifier}
        </span>
      </div>

      {/* Digniin haddii Password-ku weli yahay 123456 */}
      {user?.password === '123456' && (
        <Link
          href="/profile"
          className="block bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-800 text-sm shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Fadlan beddel Password-kaaga!</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Waxaad weli isticmaalaysaa password-ka caadiga ah (123456). Taabo halkan si aad u beddesho.
              </p>
            </div>
          </div>
        </Link>
      )}

      {/* Batoonka Weyn ee Cabashada */}
      <Link
        href="/new-ticket"
        className="flex items-center justify-center gap-2.5 w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-emerald-200 transition"
      >
        <PlusCircle className="w-5 h-5" />
        <span>Gudbi Cabasho Cusub</span>
      </Link>

      {/* Tirakoobka Cabashooyinka */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Xaaladda Cabashooyinkaaga</h3>
        {loading ? (
          <div className="text-center py-6 text-slate-400 text-sm">Waa la soo rarayaa...</div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center gap-2 text-amber-600 mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-semibold">Pending</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stats.pending}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center gap-2 text-teal-600 mb-1">
                <Loader2 className="w-4 h-4" />
                <span className="text-xs font-semibold">Ongoing</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stats.ongoing}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center gap-2 text-emerald-600 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs font-semibold">Resolved</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stats.resolved}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center gap-2 text-rose-600 mb-1">
                <XCircle className="w-4 h-4" />
                <span className="text-xs font-semibold">Rejected</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stats.rejected}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}