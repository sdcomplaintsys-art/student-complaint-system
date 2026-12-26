'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, PlusCircle, MessageSquare, History, User, LogOut } from 'lucide-react';

export default function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    if (!confirm('Ma hubtaa inaad ka baxdo akoonkaaga?')) return;
    localStorage.removeItem('student_user');
    router.push('/login');
  };

  const navItems = [
    { href: '/dashboard', label: 'Home', icon: Home },
    { href: '/new-ticket', label: 'New', icon: PlusCircle },
    { href: '/my-tickets', label: 'Tickets', icon: MessageSquare },
    { href: '/history', label: 'History', icon: History },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-white rounded-full p-0.5 flex items-center justify-center overflow-hidden shadow-sm">
              <img
                src="/logo.png"
                alt="Green Hope University"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-bold text-sm leading-tight">Green Hope University</h1>
              <p className="text-[11px] text-emerald-100">Student Portal</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Ka bax"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-white"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-emerald-100 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <div className="max-w-lg mx-auto flex justify-around items-center h-16 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center w-full h-full gap-1 transition ${
                  isActive ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}