'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Sparkles, 
  Target, 
  Milestone, 
  LogOut, 
  Menu, 
  X, 
  Award
} from 'lucide-react';
import { UserProfile } from '@/lib/types';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

interface SidebarProps {
  wellnessScore?: number;
  userProfile?: UserProfile | null;
}

export default function Sidebar({ wellnessScore = 82, userProfile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'AI Insights', path: '/insights', icon: Sparkles },
    { name: 'Goals Planner', path: '/goals', icon: Target },
    { name: 'Life Journey', path: '/journey', icon: Milestone },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/auth');
    } catch (err) {
      console.error('Error logging out:', err);
      router.push('/auth');
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0 || !parts[0]) return 'US';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const displayName = userProfile?.full_name || 'Aditya Sharma';

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-success border-success/30 bg-success/10';
    if (score >= 70) return 'text-secondary border-secondary/30 bg-secondary/10';
    return 'text-warning border-warning/30 bg-warning/10';
  };

  return (
    <>
      {/* Mobile Hamburger Header */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-slate-950/80 backdrop-blur-md border-b border-white/5 sticky top-0 z-50">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-bold text-white text-sm tracking-wider glow-cyan">
            SBI
          </div>
          <span className="font-semibold text-white tracking-wide text-md">LifePilot AI</span>
        </Link>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 text-slate-400 hover:text-white transition-colors"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Main Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 glass-card rounded-none border-r border-white/5 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:sticky lg:h-screen
      `}>
        <div>
          {/* Header Branding */}
          <div className="p-6 border-b border-white/5 hidden lg:block">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-extrabold text-white text-lg tracking-wider glow-cyan">
                SBI
              </div>
              <div>
                <h1 className="font-bold text-white tracking-wide text-lg leading-tight">LifePilot AI</h1>
                <p className="text-xs text-secondary font-medium">Agentic Wealth Engine</p>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5 mt-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                    ${isActive 
                      ? 'bg-gradient-to-r from-primary/30 to-secondary/15 text-white border-l-4 border-secondary' 
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-secondary' : 'text-slate-400'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Profile Card & Log Out */}
        <div className="p-4 border-t border-white/5 space-y-4">
          {/* User Score Card */}
          <div className={`p-3 rounded-xl border flex items-center justify-between ${getScoreColor(wellnessScore)}`}>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5" />
              <div className="text-left">
                <p className="text-[10px] uppercase tracking-wider font-bold opacity-80">Wellness Score</p>
                <p className="text-sm font-black">{wellnessScore} / 100</p>
              </div>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/10">
              {wellnessScore >= 85 ? 'Excellent' : wellnessScore >= 70 ? 'Good' : 'Fair'}
            </span>
          </div>

          {/* User Info */}
          <div className="flex items-center justify-between px-2">
            <Link 
              href="/profile" 
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 group hover:opacity-90 transition-all cursor-pointer"
              title="View Profile Settings"
            >
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/10 group-hover:border-secondary/40 flex items-center justify-center font-bold text-secondary text-sm uppercase transition-colors">
                {getInitials(displayName)}
              </div>
              <div className="text-left leading-tight max-w-[120px]">
                <h4 className="text-xs font-semibold text-white truncate group-hover:text-secondary transition-colors" title={displayName}>
                  {displayName}
                </h4>
                <p className="text-[10px] text-slate-500 truncate" title={userProfile?.email || 'Premium Account'}>
                  {userProfile?.email || 'Premium Account'}
                </p>
              </div>
            </Link>

            <button 
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-destructive transition-colors rounded-lg hover:bg-white/5"
              title="Logout to Auth"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}
    </>
  );
}
