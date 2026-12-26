'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { User } from '@/types';
import { LayoutDashboard, MessageSquareWarning, History, Users, LogOut } from 'lucide-react';

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [canManageUsers, setCanManageUsers] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('admin_user');
    if (stored) {
      const admin: User = JSON.parse(stored);
      if (admin.identifier === 'admin' || admin.can_manage_users) {
        setCanManageUsers(true);
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('admin_user');
    router.push('/admin-login');
  };

  const links = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { href: '/admin/history', label: 'Ticket History', icon: History },
    ...(canManageUsers
      ? [{ href: '/admin/students', label: 'Students & Admins', icon: Users }]
      : []),
  ];

  return (
    <aside className="w-64 bg-emerald-950 text-white flex flex-col min-h-screen shrink-0 shadow-xl">
      <div className="p-5 border-b border-emerald-900 flex items-center gap-3">
        <div className="w-11 h-11 bg-white rounded-full p-1 flex items-center justify-center shrink-0 overflow-hidden">
          <img
            src="/logo.png"
            alt="Green Hope University"
            className="w-full h-full object-contain"
          />
        </div>
        <div>
          <h1 className="font-bold text-sm leading-tight">Green Hope University</h1>
          <p className="text-[11px] text-emerald-300">Admin Panel</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5">
        {links.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                  : 'text-emerald-100/75 hover:bg-emerald-900/60 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-emerald-900">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition"
        >
          <LogOut className="w-5 h-5" />
          <span>Ka Bax (Logout)</span>
        </button>
      </div>
    </aside>
  );
}