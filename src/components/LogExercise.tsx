import React, { useState, useEffect } from 'react';
import { UserProfile, ExerciseLog, EXERCISE_PRESETS } from '../types';
import { getExerciseLogs, addExerciseLog, deleteLog, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion } from 'motion/react';
import { Dumbbell, Plus, Trash2, History, Flame, Clock, Search, Loader2 } from 'lucide-react';
import { formatDate, cn } from '../lib/utils';

import { toast } from 'sonner';

interface LogExerciseProps {
  profile: UserProfile;
}

export default function LogExercise({ profile }: LogExerciseProps) {
  const [exerciseName, setExerciseName] = useState('');
  const [calories, setCalories] = useState('');
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState<string>(formatDate(new Date()));
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getExerciseLogs(profile.uid, date);
        // Sort in memory: descending by createdAt
        data.sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setLogs(data);
      } catch (error) {
        console.error("Error fetching exercise logs:", error);
      }
    };
    
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [profile.uid, date]);

  const filteredPresets = EXERCISE_PRESETS.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectPreset = (preset: typeof EXERCISE_PRESETS[0]) => {
    setExerciseName(preset.name);
    // Default to 30 mins if duration is empty
    const mins = duration ? Number(duration) : 30;
    setDuration(mins.toString());
    setCalories(Math.round(preset.caloriesPerMinute * mins).toString());
    setSearchQuery(''); // Clear search query after selection
  };

  const handleDurationChange = (val: string) => {
    setDuration(val);
    const preset = EXERCISE_PRESETS.find(p => p.name === exerciseName);
    if (preset && val) {
      setCalories(Math.round(preset.caloriesPerMinute * Number(val)).toString());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseName || !calories) return;

    setLoading(true);
    try {
      const log: ExerciseLog = {
        uid: profile.uid,
        exerciseName,
        calories: Number(calories),
        duration: Number(duration) || 0,
        date,
        createdAt: new Date().toISOString(),
      };
      await addExerciseLog(log);
      toast.success('运动已添加');
      setExerciseName('');
      setCalories('');
      setDuration('');
      setSearchQuery('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'exerciseLogs');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLog('exerciseLogs', id);
      toast.info('记录已删除');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `exerciseLogs/${id}`);
    }
  };

  const totalCalories = logs.reduce((acc, log) => acc + log.calories, 0);

  return (
    <div className="space-y-10 pb-24 lg:pb-0">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">运动记录</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">追踪你的每一次汗水</p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-blue-50 text-blue-600 shadow-sm">
          <Dumbbell className="h-7 w-7" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Log Form */}
        <div className="lg:col-span-1">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
          >
            <h3 className="text-xl font-black text-zinc-900 mb-8">添加运动</h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="relative">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">搜索运动</label>
                <div className="relative mt-2">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="例如：跑步、游泳..."
                    className="block w-full rounded-2xl border-zinc-100 bg-zinc-50 pl-11 pr-5 py-4 text-sm font-bold focus:border-emerald-500 focus:ring-emerald-500"
                  />
                </div>
                
                {searchQuery && (
                  <div className="absolute z-10 mt-2 max-h-48 w-full overflow-y-auto rounded-2xl bg-white p-2 shadow-2xl border border-zinc-100 custom-scrollbar">
                    {filteredPresets.map(preset => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-bold hover:bg-zinc-50"
                      >
                        <span>{preset.name}</span>
                        <span className="text-[10px] text-zinc-400">{preset.caloriesPerMinute} kcal/min</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">已选运动</label>
                  <input
                    type="text"
                    value={exerciseName}
                    onChange={e => setExerciseName(e.target.value)}
                    placeholder="选择或输入运动名称"
                    className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">时长 (分钟)</label>
                    <input
                      type="number"
                      value={duration}
                      onChange={e => handleDurationChange(e.target.value)}
                      placeholder="0"
                      className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">消耗 (kcal)</label>
                    <input
                      type="number"
                      value={calories}
                      onChange={e => setCalories(e.target.value)}
                      placeholder="0"
                      className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">日期</label>
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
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
                {loading ? '保存中...' : '确认添加'}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Daily Summary & History */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-50">
                  <History className="h-5 w-5 text-zinc-400" />
                </div>
                <h3 className="text-xl font-black text-zinc-900">今日运动清单</h3>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-blue-50 px-4 py-2 text-blue-700">
                <Flame className="h-4 w-4" />
                <span className="text-sm font-black">{totalCalories} kcal</span>
              </div>
            </div>

            <div className="space-y-4">
              {logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="rounded-full bg-zinc-50 p-8 text-zinc-200">
                    <Dumbbell className="h-12 w-12" />
                  </div>
                  <p className="mt-6 text-sm font-bold text-zinc-400">今天还没有记录任何运动</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="group flex items-center gap-4 rounded-[2rem] bg-zinc-50 p-5 transition-all hover:bg-zinc-100">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Dumbbell className="h-6 w-6 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-black text-zinc-900">{log.exerciseName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        <Clock className="h-3 w-3" />
                        <span>{log.duration} 分钟</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-lg font-black text-emerald-600">-{log.calories} <span className="text-[10px] text-zinc-400">kcal</span></p>
                      <button
                        onClick={() => log.id && handleDelete(log.id)}
                        className="flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[10px] font-bold text-red-500 transition-all hover:bg-red-100 active:scale-90"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>删除</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
