import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, setDoc, doc, deleteDoc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Key, Plus, Trash2, Shield, User as UserIcon, Check, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

export default function KeyManagement() {
  const [keys, setKeys] = useState<any[]>([]);
  const [newKey, setNewKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const q = collection(db, 'access_keys');
    const unsubscribe = onSnapshot(q, (snap) => {
      const keyList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setKeys(keyList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching keys:", error);
      toast.error('无法获取密钥列表，请检查权限');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAddKey = async () => {
    if (!newKey.trim()) return;
    try {
      await setDoc(doc(db, 'access_keys', newKey.trim()), {
        createdAt: new Date().toISOString(),
        status: 'active'
      });
      setNewKey('');
      setIsAdding(false);
      toast.success('密钥已添加');
    } catch (error) {
      console.error("Error adding key:", error);
      toast.error('添加失败');
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (!window.confirm('确定要删除此密钥吗？')) return;
    try {
      await deleteDoc(doc(db, 'access_keys', id));
      toast.info('密钥已删除');
    } catch (error) {
      console.error("Error deleting key:", error);
      toast.error('删除失败');
    }
  };

  const toggleKeyStatus = async (id: string, currentStatus: string) => {
    try {
      await setDoc(doc(db, 'access_keys', id), {
        status: currentStatus === 'active' ? 'revoked' : 'active'
      }, { merge: true });
      toast.success('状态已更新');
    } catch (error) {
      console.error("Error updating key status:", error);
      toast.error('更新失败');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">密钥管理</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">授权其他用户访问系统</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 rounded-2xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white shadow-xl transition-all hover:bg-zinc-800 active:scale-95"
        >
          <Plus className="h-5 w-5" />
          生成新密钥
        </button>
      </header>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="rounded-[2.5rem] bg-white p-8 shadow-xl border border-zinc-100"
          >
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="relative flex-1">
                <Key className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="输入自定义密钥 (例如: 123456)"
                  className="w-full rounded-2xl border-zinc-100 bg-zinc-50 py-4 pl-12 pr-4 font-bold outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddKey}
                  className="flex-1 rounded-2xl bg-emerald-600 px-8 py-4 font-bold text-white shadow-lg shadow-emerald-900/10 transition-all hover:bg-emerald-500 active:scale-95 md:flex-none"
                >
                  确认添加
                </button>
                <button
                  onClick={() => setIsAdding(false)}
                  className="rounded-2xl bg-zinc-100 px-8 py-4 font-bold text-zinc-500 transition-all hover:bg-zinc-200 active:scale-95"
                >
                  取消
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {keys.map((key) => (
          <motion.div
            key={key.id}
            layout
            className="group relative overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-xl border border-zinc-100 transition-all hover:shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-50 text-zinc-400 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-colors">
                  <Key className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-black tracking-tight text-zinc-900">{key.id}</h3>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${key.status === 'revoked' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                      {key.status === 'revoked' ? '已撤销' : '有效'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => toggleKeyStatus(key.id, key.status)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all active:scale-90 ${
                    key.status === 'revoked' 
                    ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' 
                    : 'bg-zinc-50 text-zinc-400 hover:bg-zinc-100'
                  }`}
                  title={key.status === 'revoked' ? '恢复' : '撤销'}
                >
                  {key.status === 'revoked' ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                </button>
                <button
                  onClick={() => handleDeleteKey(key.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-400 transition-all hover:bg-red-100 hover:text-red-600 active:scale-90"
                  title="删除"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-8 space-y-3 border-t border-zinc-50 pt-6">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">绑定用户</span>
                <span className="text-xs font-bold text-zinc-600 truncate max-w-[120px]">
                  {key.uid ? key.uid.slice(0, 8) + '...' : '未绑定'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">创建时间</span>
                <span className="text-xs font-bold text-zinc-600">
                  {key.createdAt ? new Date(key.createdAt).toLocaleDateString() : '未知'}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {keys.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[2rem] bg-zinc-50 text-zinc-200">
            <Shield className="h-10 w-10" />
          </div>
          <h3 className="text-xl font-bold text-zinc-900">暂无授权密钥</h3>
          <p className="mt-2 text-zinc-400">点击右上角按钮生成第一个访问密钥</p>
        </div>
      )}
    </div>
  );
}
