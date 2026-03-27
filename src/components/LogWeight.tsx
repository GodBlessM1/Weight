import React, { useState, useEffect } from 'react';
import { UserProfile, WeightLog } from '../types';
import { getWeightLogs, addWeightLog, deleteLog, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion } from 'motion/react';
import { Scale, Plus, Trash2, History, Loader2, TrendingDown } from 'lucide-react';
import { formatDate } from '../lib/utils';

interface LogWeightProps {
  profile: UserProfile;
}

export default function LogWeight({ profile }: LogWeightProps) {
  const [weight, setWeight] = useState<string>('');
  const [date, setDate] = useState<string>(formatDate(new Date()));
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getWeightLogs(profile.uid);
        setLogs(data);
      } catch (error) {
        console.error("Error fetching weight logs:", error);
      }
    };
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [profile.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight || isNaN(Number(weight))) return;

    setLoading(true);
    try {
      const log: WeightLog = {
        uid: profile.uid,
        weight: Number(weight),
        date,
        createdAt: new Date().toISOString(),
      };
      await addWeightLog(log);
      setWeight('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'weightLogs');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLog('weightLogs', id);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `weightLogs/${id}`);
    }
  };

  const currentWeight = logs[0]?.weight || profile.currentWeight;
  const weightDiff = logs.length > 1 ? (logs[0].weight - logs[1].weight).toFixed(1) : '0.0';

  return (
    <div className="space-y-10 pb-24 lg:pb-0">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">体重记录</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">见证你的每一次改变</p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-emerald-50 text-emerald-600 shadow-sm">
          <Scale className="h-7 w-7" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Log Form */}
        <div className="lg:col-span-1 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
          >
            <h3 className="text-xl font-black text-zinc-900 mb-8">记录体重</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">当前体重 (kg)</label>
                <div className="relative mt-2">
                  <input
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={e => setWeight(e.target.value)}
                    placeholder="0.0"
                    className="block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold focus:border-emerald-500 focus:ring-emerald-500"
                    required
                  />
                  <div className="absolute inset-y-0 right-5 flex items-center text-xs font-bold text-zinc-400">
                    kg
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">日期</label>
                <div className="relative mt-2">
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold focus:border-emerald-500 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-[1.5rem] bg-emerald-600 py-5 text-sm font-black text-white shadow-xl shadow-emerald-100 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                {loading ? '保存中...' : '确认记录'}
              </button>
            </form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-[2.5rem] bg-emerald-600 p-8 text-white shadow-xl shadow-emerald-100"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest opacity-80">当前状态</p>
              <TrendingDown className="h-5 w-5 opacity-80" />
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-black">{currentWeight}</span>
              <span className="text-sm font-bold opacity-80">kg</span>
            </div>
            <p className="mt-2 text-xs font-bold">
              较上次: <span className={Number(weightDiff) <= 0 ? 'text-white' : 'text-red-200'}>
                {Number(weightDiff) > 0 ? '+' : ''}{weightDiff} kg
              </span>
            </p>
          </motion.div>
        </div>

        {/* History */}
        <div className="lg:col-span-2">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-50">
                <History className="h-5 w-5 text-zinc-400" />
              </div>
              <h3 className="text-xl font-black text-zinc-900">历史记录</h3>
            </div>
            
            <div className="overflow-hidden rounded-[2rem] border border-zinc-50">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50/50 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <tr>
                    <th className="px-8 py-5">日期</th>
                    <th className="px-8 py-5">体重</th>
                    <th className="px-8 py-5 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center">
                          <Scale className="h-10 w-10 text-zinc-200" />
                          <p className="mt-4 font-bold text-zinc-400">暂无记录，开始你的蜕变之旅吧！</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="group hover:bg-zinc-50/50 transition-colors">
                        <td className="px-8 py-5 font-bold text-zinc-600">{log.date}</td>
                        <td className="px-8 py-5">
                          <span className="text-lg font-black text-emerald-600">{log.weight}</span>
                          <span className="ml-1 text-[10px] font-bold text-zinc-400">kg</span>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <button
                            onClick={() => log.id && handleDelete(log.id)}
                            className="rounded-xl p-2 text-zinc-300 hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
