import { useState, useEffect } from 'react';
import { UserProfile, HealthMetrics, WeightLog, FoodLog, ExerciseLog } from '../types';
import { calculateMetrics } from '../lib/calculations';
import { getWeightLogs, getFoodLogs, getExerciseLogs, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, 
  Flame, 
  Scale, 
  Utensils, 
  Dumbbell, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  ChevronRight,
  Info
} from 'lucide-react';
import { cn, formatDate } from '../lib/utils';
import LogWeight from './LogWeight';
import LogFood from './LogFood';
import LogExercise from './LogExercise';
import AICoach from './AICoach';
import Progress from './Progress';
import KeyManagement from './KeyManagement';

interface DashboardProps {
  profile: UserProfile;
  activeTab?: string;
}

export default function Dashboard({ profile, activeTab = 'dashboard' }: DashboardProps) {
  const [metrics, setMetrics] = useState<HealthMetrics>(calculateMetrics(profile));
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [loading, setLoading] = useState(true);

  const today = formatDate(new Date());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [wLogs, fLogs, eLogs] = await Promise.all([
          getWeightLogs(profile.uid),
          getFoodLogs(profile.uid, today),
          getExerciseLogs(profile.uid, today)
        ]);
        
        setWeightLogs(wLogs);
        setFoodLogs(fLogs);
        setExerciseLogs(eLogs);
        
        if (wLogs.length > 0) {
          setMetrics(calculateMetrics(profile, wLogs[0].weight));
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // Poll every 30 seconds for updates
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [profile, today]);

  const consumedCalories = foodLogs.reduce((acc, log) => acc + log.calories, 0);
  const burnedCalories = exerciseLogs.reduce((acc, log) => acc + log.calories, 0);
  const remainingCalories = metrics.dailyCalorieTarget - consumedCalories + burnedCalories;

  const proteinConsumed = foodLogs.reduce((acc, log) => acc + log.protein, 0);
  const carbsConsumed = foodLogs.reduce((acc, log) => acc + log.carbs, 0);
  const fatConsumed = foodLogs.reduce((acc, log) => acc + log.fat, 0);

  const renderDashboard = () => (
    <div className="space-y-8 pb-24 lg:pb-0">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-black tracking-tight text-zinc-900 lg:text-4xl">
          你好, {profile.displayName} 👋
        </h1>
        <p className="text-zinc-500 font-medium italic">
          {weightLogs.length > 1 && weightLogs[0].weight < weightLogs[1].weight 
            ? "太棒了！你的体重正在稳步下降，继续保持。"
            : "每一天的坚持都是在为更好的自己投资。"}
        </p>
      </header>

      {/* Header Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="group relative overflow-hidden rounded-[2rem] bg-zinc-900 p-8 text-white shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">剩余热量</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
              <Flame className="h-5 w-5 text-emerald-400" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-black">{Math.round(remainingCalories)}</span>
            <span className="text-xs font-bold text-zinc-500">kcal</span>
          </div>
          <div className="mt-6 h-2 w-full rounded-full bg-white/5 overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (consumedCalories / metrics.dailyCalorieTarget) * 100)}%` }}
              className="h-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]" 
            />
          </div>
          <div className="mt-4 flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            <span>已摄入 {Math.round(consumedCalories)}</span>
            <span>目标 {Math.round(metrics.dailyCalorieTarget)}</span>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="group relative overflow-hidden rounded-[2rem] bg-white p-8 shadow-sm border border-zinc-100 transition-all hover:shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">当前体重</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50">
              <Scale className="h-5 w-5 text-emerald-600" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">
              {weightLogs.length > 0 ? weightLogs[0].weight : profile.initialWeight}
            </span>
            <span className="text-xs font-bold text-zinc-400">kg</span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            {weightLogs.length > 1 ? (
              <div className={cn(
                "flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold",
                weightLogs[0].weight < weightLogs[1].weight ? "bg-emerald-50 text-emerald-600" : 
                weightLogs[0].weight > weightLogs[1].weight ? "bg-red-50 text-red-600" : "bg-zinc-50 text-zinc-500"
              )}>
                {weightLogs[0].weight < weightLogs[1].weight ? (
                  <TrendingDown className="h-3 w-3" />
                ) : weightLogs[0].weight > weightLogs[1].weight ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <Minus className="h-3 w-3" />
                )}
                {Math.abs(weightLogs[0].weight - weightLogs[1].weight).toFixed(1)} kg
              </div>
            ) : (
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">暂无对比数据</span>
            )}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="group relative overflow-hidden rounded-[2rem] bg-white p-8 shadow-sm border border-zinc-100 transition-all hover:shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">健康评分</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50">
              <Activity className="h-5 w-5 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-black text-zinc-900">85</span>
            <span className="text-xs font-bold text-zinc-400">/ 100</span>
          </div>
          <div className="mt-6 flex gap-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={cn("h-1.5 flex-1 rounded-full", i <= 3 ? "bg-emerald-500" : "bg-zinc-100")} />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Macros & Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Macros */}
        <div className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black text-zinc-900">营养分布</h3>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-50">
              <TrendingUp className="h-5 w-5 text-zinc-400" />
            </div>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
                <span className="text-zinc-400">蛋白质</span>
                <span className="text-zinc-900">{Math.round(proteinConsumed)}g / {Math.round(metrics.macros.protein)}g</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-50 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (proteinConsumed / metrics.macros.protein) * 100)}%` }}
                  className="h-full bg-blue-500" 
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
                <span className="text-zinc-400">碳水化合物</span>
                <span className="text-zinc-900">{Math.round(carbsConsumed)}g / {Math.round(metrics.macros.carbs)}g</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-50 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (carbsConsumed / metrics.macros.carbs) * 100)}%` }}
                  className="h-full bg-amber-500" 
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
                <span className="text-zinc-400">脂肪</span>
                <span className="text-zinc-900">{Math.round(fatConsumed)}g / {Math.round(metrics.macros.fat)}g</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-50 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (fatConsumed / metrics.macros.fat) * 100)}%` }}
                  className="h-full bg-red-500" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-[2.5rem] bg-white p-8 shadow-sm border border-zinc-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black text-zinc-900">今日动态</h3>
            <button className="text-xs font-bold text-emerald-600">查看全部</button>
          </div>
          <div className="space-y-4">
            {foodLogs.length === 0 && exerciseLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-zinc-50 p-6 text-zinc-200">
                  <Activity className="h-10 w-10" />
                </div>
                <p className="mt-4 text-sm font-bold text-zinc-400">今天还没有任何记录</p>
              </div>
            ) : (
              <div className="max-h-[280px] overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                {foodLogs.map(log => (
                  <div key={log.id} className="flex items-center gap-4 rounded-2xl bg-zinc-50 p-4 transition-all hover:bg-zinc-100">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      <Utensils className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-zinc-900">{log.foodName}</p>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        {log.mealType === 'breakfast' ? '早餐' : log.mealType === 'lunch' ? '午餐' : log.mealType === 'dinner' ? '晚餐' : '加餐'}
                      </p>
                    </div>
                    <span className="text-sm font-black text-zinc-900">+{log.calories}</span>
                  </div>
                ))}
                {exerciseLogs.map(log => (
                  <div key={log.id} className="flex items-center gap-4 rounded-2xl bg-zinc-50 p-4 transition-all hover:bg-zinc-100">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                      <Dumbbell className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-zinc-900">{log.exerciseName}</p>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{log.duration} 分钟</p>
                    </div>
                    <span className="text-sm font-black text-emerald-600">-{log.calories}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'diet': return <LogFood profile={profile} />;
      case 'exercise': return <LogExercise profile={profile} />;
      case 'weight': return <LogWeight profile={profile} />;
      case 'progress': return <Progress profile={profile} />;
      case 'coach': return <AICoach profile={profile} />;
      case 'keys': return <KeyManagement />;
      default: return renderDashboard();
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -10 }}
        transition={{ duration: 0.2 }}
      >
        {renderContent()}
      </motion.div>
    </AnimatePresence>
  );
}
