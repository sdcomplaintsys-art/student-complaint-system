'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { generateSecretCode } from '@/lib/utils';
import { TicketCategory, User } from '@/types';
import { Send, ShieldAlert, AlertCircle } from 'lucide-react';

export default function NewTicketPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TicketCategory>('exams');
  const [message, setMessage] = useState('');

  const [className, setClassName] = useState('');
  const [optionalName, setOptionalName] = useState('');
  const [optionalStudentId, setOptionalStudentId] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const titlePlaceholders: Record<TicketCategory, string> = {
    exams: 'Example: JavaScript Exam Result',
    finance: 'Example: Semester Fee or Other Issue',
    general: 'Example: Class Issue or Other Problem',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const stored = localStorage.getItem('student_user');
      if (!stored) {
        router.push('/login');
        return;
      }
      const user: User = JSON.parse(stored);

      const isGeneral = category === 'general';
      const secretCode = isGeneral ? generateSecretCode() : null;
      const isAnonymous = isGeneral && !optionalName.trim() && !optionalStudentId.trim();

      const { data: ticketData, error: ticketError } = await supabase
        .from('tickets')
        .insert({
          student_id: user.id,
          title: title.trim(),
          category,
          status: 'pending',
          secret_code: secretCode,
          class_name: isGeneral ? className.trim() : null,
          is_anonymous: isAnonymous,
          optional_name: isGeneral && optionalName.trim() ? optionalName.trim() : null,
          optional_student_id:
            isGeneral && optionalStudentId.trim() ? optionalStudentId.trim() : null,
        })
        .select()
        .single();

      if (ticketError || !ticketData) {
        throw new Error('Failed to submit the complaint.');
      }

      const { error: msgError } = await supabase.from('messages').insert({
        ticket_id: ticketData.id,
        sender_id: user.id,
        sender_role: 'student',
        message_text: message.trim(),
      });

      if (msgError) {
        throw new Error('Failed to save the message.');
      }

      router.push(`/my-tickets/${ticketData.id}`);
    } catch {
      setError('Something went wrong while sending your complaint. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-800">New Complaint</h2>
        <p className="text-xs text-slate-500">Fill in the form below to submit your complaint.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-100 space-y-4"
      >
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2.5 rounded-xl flex items-center gap-2 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Complaint Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TicketCategory)}
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          >
            <option value="exams">Exams</option>
            <option value="finance">Finance</option>
            <option value="general">General / Anonymous</option>
          </select>
        </div>

        {category === 'general' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-3">
            <div className="flex items-start gap-2.5 text-emerald-800">
              <ShieldAlert className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed">
                <strong>Anonymous Complaint:</strong> The system will give this complaint a unique{' '}
                <span className="font-semibold">Secret Code</span>. Your name and Student ID will not
                be shown to the admin unless you enter them below.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Class Name *
              </label>
              <input
                type="text"
                required
                placeholder="Example: IT Semester 8 Part Time"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-emerald-200 bg-white text-sm text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 border-t border-emerald-200/60">
              <p className="text-[11px] font-medium text-emerald-700">
                Optional (Leave blank if you want to hide your name and ID):
              </p>
              <input
                type="text"
                placeholder="Your Name (Optional)"
                value={optionalName}
                onChange={(e) => setOptionalName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                placeholder="Your Student ID (Optional)"
                value={optionalStudentId}
                onChange={(e) => setOptionalStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Complaint Title *
          </label>
          <input
            type="text"
            required
            placeholder={titlePlaceholders[category]}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Complaint Details *
          </label>
          <textarea
            required
            rows={4}
            placeholder="Write your complaint details here..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-3.5 rounded-xl shadow-md shadow-emerald-200 transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{loading ? 'Sending...' : 'Submit Complaint'}</span>
        </button>
      </form>
    </div>
  );
}