'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Lock, User as UserIcon, AlertCircle } from 'lucide-react';

export default function StudentLoginPage() {
  const router = useRouter();
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setStudentId('');
    setPassword('');
    setError('');
    setLoading(false);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: dbError } = await supabase
        .from('users')
        .select('*')
        .eq('identifier', studentId.trim())
        .eq('password', password)
        .eq('role', 'student')
        .single();

      if (dbError || !data) {
        setError('Student ID ama Password-ka waa khalad!');
        setLoading(false);
        return;
      }

      localStorage.setItem('student_user', JSON.stringify(data));
      setLoading(false);
      router.push('/dashboard');
    } catch {
      setError('Cilad ayaa dhacday, fadlan isku day mar kale.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-emerald-100 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-center text-white">
          <div className="w-20 h-20 bg-white rounded-full p-1.5 shadow-md mx-auto mb-3 flex items-center justify-center overflow-hidden">
            <img
              src="/logo.png"
              alt="Green Hope University"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-wide">Green Hope University</h1>
          <p className="text-emerald-100 text-sm mt-1">Student Complaint Portal</p>
        </div>

        <form onSubmit={handleLogin} autoComplete="off" className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Student ID</label>
            <div className="relative">
              <UserIcon className="w-5 h-5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoComplete="off"
                placeholder="Tusaale: 7595"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-5 h-5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoComplete="new-password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition text-slate-800"
              />
            </div>
            {/* <p className="text-xs text-slate-400 mt-1.5">
              Marka u horreysa Password-ku waa:{' '}
              <span className="font-semibold text-emerald-600">123456</span>
            </p> */}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-3 rounded-xl shadow-md shadow-emerald-200 transition disabled:opacity-50"
          >
            {loading ? 'Waa la hubinayaa...' : 'Soo Gal (Login)'}
          </button>

          <div className="pt-4 border-t border-slate-100 text-center">
            <Link
              href="/admin-login"
              className="text-sm text-teal-600 hover:text-teal-700 font-medium"
            >
              Maamulka (Administration)? Halkan ka gal →
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}