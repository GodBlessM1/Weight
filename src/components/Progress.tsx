import { useState, useEffect } from 'react';
import { UserProfile, WeightLog, FoodLog, ExerciseLog } from '../types';
import { getWeightLogs, getFoodLogs, getExerciseLogs, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { motion } from 'motion/react';
import { TrendingUp, Scale, Flame, Target, Award, Zap } from 'lucide-react';
import { formatDate } from '../lib/utils';

interface ProgressProps {
  profile: UserProfile;
}

export default function Progress({ profile }: ProgressProps) {
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    const fetchAllLogs = async () => {
      try {
        const [wLogs, fLogs, eLogs] = await Promise.all([
          getWeightLogs(profile.uid, 90),
          getFoodLogs(profile.uid, undefined, 300),
          getExerciseLogs(profile.uid, undefined, 300)
        ]);
        
        // Firestore queries in server.ts already sort by date desc, 
        // but Progress view expects weight logs in asc order for the chart.
        const sortedWeightLogs = [...wLogs].sort((a: any, b: any) => (a.date || '').localeCompare(b.date || ''));
        
        setWeightLogs(sortedWeightLogs);
        setFoodLogs(fLogs);
        setExerciseLogs(eLogs);
      } catch (error) {
        console.error("Error fetching progress logs:", error);
      }
    };

    fetchAllLogs();
    const interval = setInterval(fetchAllLogs, 60000); // Poll every minute
    return () => clearInterval(interval);
  }, [profile.uid]);

  // Process data for charts
  const calorieData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = formatDate(d);
    const intake = foodLogs.filter(l => l.date === dateStr).reduce((acc, l) => acc + l.calories, 0);
    const burned = exerciseLogs.filter(l => l.date === dateStr).reduce((acc, l) => acc + l.calories, 0);
    return { date: dateStr, intake, burned, net: intake - burned };
  }).reverse();

  const totalWeightLost = weightLogs.length > 1 
    ? (weightLogs[0].weight - weightLogs[weightLogs.length - 1].weight).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-10 pb-24 lg:pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">进度分析</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">洞察你的身体变化趋势</p>
        </div>
        <div className="flex gap-2 rounded-2xl bg-zinc-100 p-1.5 self-start">
          {(['7d', '30d', '90d'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`rounded-xl px-5 py-2 text-xs font-black transition-all ${
                timeRange === range ? 'bg-white text-emerald-600 shadow-sm' : 'text-zinc-400 hover:text-zinc-600'
              }`}
            >
              {range === '7d' ? '7天' : range === '30d' ? '30天' : '90天'}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Weight Trend */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50">
                <Scale className="h-5 w-5 text-emerald-500" />
              </div>
              <h3 className="text-xl font-black text-zinc-900">体重趋势</h3>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-black">{totalWeightLost} kg</span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightLogs}>
                <defs>
                  <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontWeight: 700 }}
                  tickFormatter={(val) => val.split('-').slice(1).join('/')}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontWeight: 700 }}
                  domain={['dataMin - 2', 'dataMax + 2']}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px' }}
                  itemStyle={{ fontWeight: 900, color: '#10b981' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="weight" 
                  stroke="#10b981" 
                  strokeWidth={4}
                  fillOpacity={1} 
                  fill="url(#colorWeight)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Calorie Balance */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <h3 className="text-xl font-black text-zinc-900">热量收支 (近7天)</h3>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calorieData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontWeight: 700 }}
                  tickFormatter={(val) => val.split('-').slice(1).join('/')}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#a1a1aa', fontWeight: 700 }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '20px' }} />
                <Bar dataKey="intake" name="摄入" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="burned" name="消耗" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Monthly Report Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="rounded-[3rem] bg-zinc-900 p-10 text-white shadow-2xl shadow-zinc-200 overflow-hidden relative"
      >
        <div className="absolute top-0 right-0 p-12 opacity-10">
          <Award className="h-48 w-48" />
        </div>

        <div className="flex flex-col md:flex-row gap-12 items-center relative z-10">
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3">
              <Zap className="h-6 w-6 text-yellow-400 fill-yellow-400" />
              <h3 className="text-2xl font-black">月度总结报告</h3>
            </div>
            <p className="text-zinc-400 font-medium leading-relaxed text-lg">
              本月你的表现非常出色。你已经坚持记录了 28 天的饮食，并保持了稳定的热量缺口。按照目前的趋势，你预计将在 6 月 15 日左右达到目标体重。
            </p>
            <div className="flex flex-wrap gap-6 pt-4">
              <div className="rounded-3xl bg-white/5 border border-white/10 px-6 py-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">累计减重</p>
                <p className="text-2xl font-black text-emerald-400">-3.2 kg</p>
              </div>
              <div className="rounded-3xl bg-white/5 border border-white/10 px-6 py-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">平均缺口</p>
                <p className="text-2xl font-black text-blue-400">450 kcal</p>
              </div>
              <div className="rounded-3xl bg-white/5 border border-white/10 px-6 py-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">坚持指数</p>
                <p className="text-2xl font-black text-orange-400">92%</p>
              </div>
            </div>
          </div>
          <div className="w-full md:w-64 flex justify-center">
            <div className="relative h-48 w-48">
              <svg className="h-full w-full" viewBox="0 0 36 36">
                <path
                  className="stroke-white/5"
                  strokeWidth="3"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="stroke-emerald-500"
                  strokeWidth="3"
                  strokeDasharray="92, 100"
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <text x="18" y="20.35" className="text-[8px] font-black fill-white" textAnchor="middle">92%</text>
              </svg>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
