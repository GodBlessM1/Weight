import React, { useState } from 'react';
import { UserProfile } from '../types';
import { logout, auth } from '../lib/firebase';
import { 
  LayoutDashboard, 
  Utensils, 
  Dumbbell, 
  TrendingUp, 
  MessageSquare, 
  LogOut,
  Menu,
  X,
  Scale,
  User as UserIcon,
  ShieldCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

import { Toaster } from 'sonner';

const ADMIN_EMAIL = 'zhaoyuc0412@gmail.com';

interface LayoutProps {
  user: { uid: string };
  profile: UserProfile;
  children: React.ReactNode;
}

export default function Layout({ user, profile, children }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const navItems = [
    { id: 'dashboard', label: '总览', icon: LayoutDashboard },
    { id: 'diet', label: '饮食', icon: Utensils },
    { id: 'exercise', label: '运动', icon: Dumbbell },
    { id: 'weight', label: '体重', icon: Scale },
    { id: 'progress', label: '进度', icon: TrendingUp },
    { id: 'coach', label: 'AI 教练', icon: MessageSquare },
  ];

  const isAdmin = auth.currentUser?.email === ADMIN_EMAIL;
  if (isAdmin) {
    navItems.push({ id: 'keys', label: '密钥管理', icon: ShieldCheck });
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 font-sans selection:bg-emerald-100 selection:text-emerald-900 pb-[env(safe-area-inset-bottom)]">
      <Toaster position="top-center" richColors />
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 flex-col bg-white lg:flex">
        <div className="flex h-24 items-center px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
              <TrendingUp className="h-6 w-6" />
            </div>
            <span className="text-xl font-black tracking-tight text-zinc-900">SmartWeight</span>
          </div>
        </div>
        
        <nav className="flex-1 space-y-2 px-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "group flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-sm font-bold transition-all duration-300",
                activeTab === item.id 
                  ? "bg-zinc-900 text-white shadow-xl shadow-zinc-200" 
                  : "text-zinc-400 hover:bg-zinc-50 hover:text-zinc-900"
              )}
            >
              <item.icon className={cn("h-5 w-5 transition-transform duration-300 group-hover:scale-110", activeTab === item.id ? "text-emerald-400" : "text-zinc-400")} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6">
          <div className="rounded-[2rem] bg-zinc-900 p-6 text-white shadow-2xl">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <UserIcon className="h-6 w-6 text-emerald-400" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="truncate text-sm font-bold">{profile.displayName}</p>
                <p className="truncate text-[10px] font-medium text-zinc-500 uppercase tracking-widest">Premium User</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 py-3 text-xs font-bold text-zinc-400 transition-all hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Top Bar */}
        <header className="flex h-20 items-center justify-between bg-white/80 px-6 backdrop-blur-xl lg:hidden pt-[env(safe-area-inset-top)]">
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 transition-all active:scale-90"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Global (SG)</span>
            </div>
            <span className="text-lg font-black tracking-tight text-zinc-900">SmartWeight</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 overflow-hidden">
             <UserIcon className="h-6 w-6 text-zinc-400" />
          </div>
        </header>

        {/* Mobile Sidebar Drawer */}
        <AnimatePresence>
          {isSidebarOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-zinc-900/60 backdrop-blur-md lg:hidden" 
                onClick={() => setIsSidebarOpen(false)} 
              />
              <motion.aside 
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 z-50 flex w-full max-w-[280px] flex-col bg-white shadow-2xl lg:hidden"
              >
                <div className="flex h-24 items-center justify-between px-8">
                  <span className="text-xl font-black text-zinc-900">菜单</span>
                  <button onClick={() => setIsSidebarOpen(false)} className="rounded-xl bg-zinc-100 p-2 text-zinc-400">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <nav className="flex-1 space-y-2 px-4">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsSidebarOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-sm font-bold transition-all",
                        activeTab === item.id 
                          ? "bg-zinc-900 text-white shadow-xl" 
                          : "text-zinc-400 hover:bg-zinc-50"
                      )}
                    >
                      <item.icon className={cn("h-5 w-5", activeTab === item.id ? "text-emerald-400" : "text-zinc-400")} />
                      {item.label}
                    </button>
                  ))}
                </nav>
                <div className="p-6">
                  <button
                    onClick={logout}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 py-4 text-sm font-bold text-red-600"
                  >
                    <LogOut className="h-5 w-5" />
                    退出登录
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Viewport */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-12">
          <div className="mx-auto max-w-6xl">
            {React.Children.map(children, child => {
              if (React.isValidElement(child)) {
                return React.cloneElement(child as React.ReactElement<any>, { activeTab });
              }
              return child;
            })}
          </div>
        </main>

        {/* Mobile Bottom Nav - Floating Style */}
        <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 right-4 z-40 lg:hidden">
          <nav className="flex h-18 items-center justify-around rounded-[2rem] bg-zinc-900/95 px-4 text-white shadow-2xl backdrop-blur-2xl">
            {navItems.slice(0, 4).map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "relative flex flex-col items-center gap-1 transition-all duration-300",
                  activeTab === item.id ? "scale-110 text-emerald-400" : "text-zinc-500"
                )}
              >
                <item.icon className="h-6 w-6" />
                {activeTab === item.id && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute -bottom-2 h-1 w-1 rounded-full bg-emerald-400" 
                  />
                )}
              </button>
            ))}
            <button
              onClick={() => setActiveTab('coach')}
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-300",
                activeTab === 'coach' ? "bg-emerald-500 text-white" : "bg-white/10 text-zinc-400"
              )}
            >
              <MessageSquare className="h-6 w-6" />
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
