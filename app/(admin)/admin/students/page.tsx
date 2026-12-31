'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { User } from '@/types';
import {
  UserPlus,
  Upload,
  Shield,
  RotateCcw,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function StudentsAndAdminsPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'students' | 'admins'>('students');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Single Student
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');

  // New Admin
  const [adminUsername, setAdminUsername] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [selectedDepts, setSelectedDepts] = useState<string[]>(['all']);
  const [canManageUsers, setCanManageUsers] = useState(false);

  const [loading, setLoading] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('admin_user');
    if (stored) {
      const admin: User = JSON.parse(stored);
      if (admin.identifier !== 'admin' && !admin.can_manage_users) {
        router.push('/admin/dashboard');
        return;
      }
      setAllowed(true);
      fetchUsers();
    }
  }, [router]);

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setUsers(data);
  };

  const toggleDept = (dept: string) => {
    if (dept === 'all') {
      setSelectedDepts(['all']);
      return;
    }

    let updated = selectedDepts.filter((d) => d !== 'all');
    if (updated.includes(dept)) {
      updated = updated.filter((d) => d !== dept);
    } else {
      updated.push(dept);
    }

    if (updated.length === 0) {
      setSelectedDepts(['all']);
    } else {
      setSelectedDepts(updated);
    }
  };

  const handleAddSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const { error } = await supabase.from('users').insert({
      identifier: studentId.trim(),
      full_name: studentName.trim(),
      password: '123456',
      role: 'student',
      department_access: 'all',
      can_manage_users: false,
    });

    if (error) {
      setFeedback({ type: 'error', text: 'This Student ID already exists or an error occurred.' });
    } else {
      setFeedback({
        type: 'success',
        text: `Student ${studentName} (${studentId}) has been registered successfully! Password: 123456`,
      });
      setStudentId('');
      setStudentName('');
      fetchUsers();
    }
    setLoading(false);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setFeedback(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');

      const studentsToInsert: {
        identifier: string;
        full_name: string;
        password: string;
        role: 'student';
        department_access: string;
        can_manage_users: boolean;
      }[] = [];

      lines.forEach((line, index) => {
        const cols = line.split(',');
        const id = cols[0]?.trim();
        const name = cols[1]?.trim() || id;

        if (index === 0 && (id.toLowerCase() === 'id' || id.toLowerCase() === 'student_id')) {
          return;
        }
        if (id) {
          studentsToInsert.push({
            identifier: id,
            full_name: name,
            password: '123456',
            role: 'student',
            department_access: 'all',
            can_manage_users: false,
          });
        }
      });

      if (studentsToInsert.length === 0) {
        setFeedback({ type: 'error', text: 'No student data was found in the CSV file.' });
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('users')
        .upsert(studentsToInsert, { onConflict: 'identifier', ignoreDuplicates: true });

      if (error) {
        setFeedback({ type: 'error', text: 'An error occurred while uploading the CSV file.' });
      } else {
        setFeedback({
          type: 'success',
          text: `${studentsToInsert.length} students have been added successfully!`,
        });
        fetchUsers();
      }
      setLoading(false);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    const accessString = selectedDepts.includes('all') ? 'all' : selectedDepts.join(',');

    const { error } = await supabase.from('users').insert({
      identifier: adminUsername.trim(),
      full_name: adminName.trim(),
      password: adminPassword,
      role: 'admin',
      department_access: accessString,
      can_manage_users: canManageUsers,
    });

    if (error) {
      setFeedback({ type: 'error', text: 'This username already exists.' });
    } else {
      setFeedback({
        type: 'success',
        text: `Admin ${adminName} (${accessString.toUpperCase()}) has been created successfully!`,
      });
      setAdminUsername('');
      setAdminName('');
      setAdminPassword('');
      setSelectedDepts(['all']);
      setCanManageUsers(false);
      fetchUsers();
    }
    setLoading(false);
  };

  const handleResetPassword = async (id: string, name: string) => {
    await supabase.from('users').update({ password: '123456' }).eq('id', id);
    setFeedback({ type: 'success', text: `${name}'s password has been reset to: 123456` });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    await supabase.from('users').delete().eq('id', id);
    fetchUsers();
  };

  if (!allowed) return null;

  const studentsList = users.filter(
    (u) =>
      u.role === 'student' &&
      (u.identifier.toLowerCase().includes(search.toLowerCase()) ||
        u.full_name.toLowerCase().includes(search.toLowerCase()))
  );

  const adminsList = users.filter((u) => u.role === 'admin');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Students & Admins Management</h2>
          <p className="text-sm text-slate-600">
            Add students individually or using a CSV file, reset passwords, or create new admins.
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => setActiveTab('students')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'students' ? 'bg-emerald-600 text-white' : 'text-slate-700'
            }`}
          >
            Students ({users.filter((u) => u.role === 'student').length})
          </button>
          <button
            onClick={() => setActiveTab('admins')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'admins' ? 'bg-emerald-600 text-white' : 'text-slate-700'
            }`}
          >
            Admins ({adminsList.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center gap-2 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === 'students' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleAddSingleStudent}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <UserPlus className="w-4 h-4" />
                <span>Add One Student</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Student ID (STD-002)"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  required
                  placeholder="Student Name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm transition"
              >
                Add Student (Password: 123456)
              </button>
            </form>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-teal-700 font-bold text-sm">
                <Upload className="w-4 h-4" />
                <span>Upload CSV File (200+ Students at Once)</span>
              </div>
              <p className="text-xs text-slate-600">
                The CSV file should have two columns: <strong>Student ID, Full Name</strong> (example:{' '}
                <code className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                  STD-101, Ahmed Ali
                </code>
                ).
              </p>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-emerald-300 rounded-xl p-4 cursor-pointer hover:bg-emerald-50/50 transition">
                <Upload className="w-6 h-6 text-emerald-600 mb-1" />
                <span className="text-xs font-semibold text-emerald-700">
                  Choose CSV File (.csv)
                </span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">Students List</h3>
              <div className="relative w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by Student ID or Name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Student ID</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentsList.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-semibold text-emerald-700">{s.identifier}</td>
                    <td className="px-5 py-3 text-slate-900">{s.full_name}</td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleResetPassword(s.id, s.full_name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 hover:bg-amber-100"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset 123456
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddAdmin}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Shield className="w-4 h-4" />
              <span>Create New Admin</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="Example: Hassan Noor"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Username</label>
              <input
                type="text"
                required
                placeholder="Example: finance_admin"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Complaint Access
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'all', label: 'All Departments' },
                  { id: 'exams', label: 'Exams' },
                  { id: 'finance', label: 'Finance' },
                  { id: 'general', label: 'General' },
                ].map((item) => {
                  const checked = selectedDepts.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition text-sm font-semibold ${
                        checked
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDept(item.id)}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Permission to Manage Students and Admins */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-200 bg-amber-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={canManageUsers}
                onChange={(e) => setCanManageUsers(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-amber-600 rounded"
              />
              <div>
                <p className="text-xs font-bold text-amber-900">
                  Manage Students and Admins
                </p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  Give this permission only to trusted people who can add or delete students and
                  admins.
                </p>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              Create Admin
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-fit">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">
              Admins List
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Complaints</th>
                  <th className="px-5 py-3">Manage Users</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminsList.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3 font-semibold text-teal-700">{a.identifier}</td>
                    <td className="px-5 py-3 text-slate-900">{a.full_name}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {a.department_access || 'all'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {a.identifier === 'admin' || a.can_manage_users ? (
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Yes
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {a.identifier !== 'admin' && (
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}