'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@/types';
import { User as UserIcon, Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function StudentProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('');

  // Password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('student_user');
    if (stored) {
      const parsed: User = JSON.parse(stored);
      setUser(parsed);
      setFullName(parsed.full_name);
    }
  }, []);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !fullName.trim()) return;
    setLoading(true);
    setMsg(null);

    const { error } = await supabase
      .from('users')
      .update({ full_name: fullName.trim() })
      .eq('id', user.id);

    if (error) {
      setMsg({ type: 'error', text: 'Waa la waayay in magaca la beddelo.' });
    } else {
      const updated = { ...user, full_name: fullName.trim() };
      localStorage.setItem('student_user', JSON.stringify(updated));
      setUser(updated);
      setMsg({ type: 'success', text: 'Magacaaga waa la cusboonaysiiyay!' });
    }
    setLoading(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setMsg(null);

    if (currentPassword !== user.password) {
      setMsg({ type: 'error', text: 'Password-kii hore (Current Password) waa khalad!' });
      return;
    }
    if (newPassword.length < 4) {
      setMsg({ type: 'error', text: 'Password-ka cusub waa inuu ka badnaadaa 4 xaraf/lambar.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg({ type: 'error', text: 'Labada Password ee cusub isma laha!' });
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from('users')
      .update({ password: newPassword })
      .eq('id', user.id);

    if (error) {
      setMsg({ type: 'error', text: 'Cilad ayaa dhacday markii password-ka la beddelayay.' });
    } else {
      const updated = { ...user, password: newPassword };
      localStorage.setItem('student_user', JSON.stringify(updated));
      setUser(updated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMsg({ type: 'success', text: 'Password-kaaga si guul leh ayaa loo beddelay!' });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Profile-kaaga</h2>
        <p className="text-xs text-slate-500">Maamul magacaaga iyo password-kaaga</p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl flex items-center gap-2 text-xs font-medium border ${
            msg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {msg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Macluumaadka Guud */}
      <form
        onSubmit={handleUpdateName}
        className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
          <UserIcon className="w-4 h-4" />
          <span>Macluumaadka Ardayga</span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">
            Student ID (Lama beddeli karo)
          </label>
          <input
            type="text"
            disabled
            value={user?.identifier || ''}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Magaca oo Dhammaystiran
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-emerald-500 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm transition disabled:opacity-50"
        >
          Keydi Magaca
        </button>
      </form>

      {/* Beddelidda Password-ka */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-3.5"
      >
        <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm">
          <Lock className="w-4 h-4" />
          <span>Beddel Password-ka</span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Current Password (Kii hore)
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-teal-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            New Password (Kan cusub)
          </label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-teal-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Confirm Password (Ku celi kan cusub)
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-teal-500 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm transition disabled:opacity-50"
        >
          Beddel Password-ka
        </button>
      </form>
    </div>
  );
}