/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { auth, loginWithKey, logout, loginWithGoogle, getProfile } from './lib/firebase';
import { UserProfile } from './types';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Layout from './components/Layout';
import { Loader2, Key, Sparkles, User as UserIcon, WifiOff, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

const ADMIN_EMAIL = 'zhaoyuc0412@gmail.com';

export default function App() {
  const [uid, setUid] = useState<string | null>(localStorage.getItem('weight_app_uid'));
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const cached = localStorage.getItem('weight_app_profile');
    return cached ? JSON.parse(cached) : null;
  });
  const [loading, setLoading] = useState(true);
  const [loginKey, setLoginKey] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isNetworkSlow, setIsNetworkSlow] = useState(false);

  // Network check for China users
  useEffect(() => {
    const checkNetwork = async () => {
      const timeout = setTimeout(() => {
        if (!isAuthReady) setIsNetworkSlow(true);
      }, 5000);

      try {
        const start = Date.now();
        // Use a China-friendly endpoint to check latency (baidu.com is fast in China)
        await fetch('https://www.baidu.com/favicon.ico', { mode: 'no-cors', cache: 'no-cache' });
        const end = Date.now();
        if (end - start > 1500) setIsNetworkSlow(true);
      } catch (e) {
        // If even baidu fails, the network is likely very slow or restricted
        setIsNetworkSlow(true);
      } finally {
        clearTimeout(timeout);
      }
    };
    checkNetwork();
  }, [isAuthReady]);

  useEffect(() => {
    // Sync with Firebase Auth state
    const authUnsubscribe = auth.onAuthStateChanged((user) => {
      setIsAuthReady(true);
      if (user) {
        console.log("Auth state changed: User is signed in", user.uid);
        const storedUid = localStorage.getItem('weight_app_uid');
        if (storedUid && storedUid !== user.uid) {
          localStorage.setItem('weight_app_uid', user.uid);
          setUid(user.uid);
        }
      }
    });

    return () => authUnsubscribe();
  }, []);

  useEffect(() => {
    if (uid) {
      // If we have a cached profile, we don't need to show the main loader
      if (!profile) setLoading(true);
      
      const fetchProfile = async () => {
        try {
          const data = await getProfile(uid);
          setProfile(data);
          localStorage.setItem('weight_app_profile', JSON.stringify(data));
        } catch (error: any) {
          console.error("Error fetching profile:", error);
          // If profile not found (404), it's a new user, so we show onboarding
          if (error.message.includes('404') || error.message.includes('未找到用户')) {
            setProfile(null);
          } else {
            // For other errors, we might want to show an error state or toast
            // but for now we just log it.
          }
        } finally {
          setLoading(false);
        }
      };

      fetchProfile();
      // Poll every 30 seconds for updates instead of using onSnapshot (which is blocked in China)
      const interval = setInterval(fetchProfile, 30000);
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [uid]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginKey) return;
    setLoading(true);
    setLoginError('');
    try {
      const newUid = await loginWithKey(loginKey);
      localStorage.setItem('weight_app_uid', newUid);
      setUid(newUid);
    } catch (error: any) {
      setLoginError(error.message || '登录失败，请检查密钥');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setLoginError('');
    try {
      const user = await loginWithGoogle();
      if (user.email === ADMIN_EMAIL) {
        localStorage.setItem('weight_app_uid', user.uid);
        setUid(user.uid);
      } else {
        await auth.signOut();
        setLoginError('非管理员请使用访问密钥登录');
      }
    } catch (error: any) {
      console.error("Google Login Error:", error);
      setLoginError('Google 登录失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading && uid) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        {isNetworkSlow && (
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs font-bold text-zinc-400 uppercase tracking-widest"
          >
            正在尝试连接服务器 (中国地区可能较慢)...
          </motion.p>
        )}
      </div>
    );
  }

  if (!uid) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center text-white">
        {isNetworkSlow && (
          <div className="absolute top-12 left-0 right-0 flex justify-center px-6">
            <div className="flex items-center gap-3 rounded-2xl bg-orange-500/10 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-orange-500 border border-orange-500/20">
              <WifiOff className="h-3 w-3" />
              检测到网络连接缓慢，建议使用加速器
            </div>
          </div>
        )}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm space-y-12"
        >
          <div className="space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.2)]">
              <Sparkles className="h-10 w-10" />
            </div>
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">SmartWeight AI</h1>
              <p className="text-zinc-400 text-sm">
                科学、个性化、动态调整的体重管理专家
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative group">
              <Key className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-emerald-500" />
              <input
                type="password"
                value={loginKey}
                onChange={(e) => setLoginKey(e.target.value)}
                placeholder="输入访问密钥"
                className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 py-4 pl-12 pr-4 text-center text-lg font-medium tracking-widest outline-none transition-all focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
            {loginError && <p className="text-sm text-red-500">{loginError}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-emerald-600 py-4 text-lg font-bold text-white shadow-[0_10px_20px_rgba(16,185,129,0.2)] transition-all hover:bg-emerald-500 active:scale-95 disabled:opacity-50"
            >
              {loading ? '验证中...' : '进入系统'}
            </button>
          </form>

          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-800"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-zinc-950 px-2 text-zinc-600 font-bold">或者</span>
            </div>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 py-4 font-bold text-white transition-all hover:bg-zinc-900 active:scale-95 disabled:opacity-50"
          >
            <UserIcon className="h-5 w-5 text-emerald-500" />
            管理员登录
          </button>

          <p className="text-xs text-zinc-600">
            私有部署版本 • 仅限授权用户访问
          </p>
        </motion.div>
      </div>
    );
  }

  if (!profile) {
    return <Onboarding user={{ uid } as any} onComplete={() => {}} />;
  }

  return (
    <Layout user={{ uid } as any} profile={profile}>
      <Dashboard profile={profile} />
    </Layout>
  );
}
