'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import MobileNav from '@/components/student/MobileNav';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem('student_user');
    if (!user) {
      router.push('/login');
    } else {
      setAuthorized(true);
    }
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50 text-emerald-700 font-medium">
        Waa la furayaa...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <MobileNav />
      <main className="max-w-lg mx-auto p-4">{children}</main>
    </div>
  );
}