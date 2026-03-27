import React, { useState } from 'react';
import { saveProfile, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Gender, ActivityLevel, GoalType, GENDER_LABELS, ACTIVITY_LABELS, GOAL_LABELS } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Check, Sparkles, User, Ruler, Target } from 'lucide-react';

interface OnboardingProps {
  user: { uid: string; displayName?: string; email?: string };
  onComplete: () => void;
}

export default function Onboarding({ user, onComplete }: OnboardingProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    uid: user.uid,
    displayName: user.displayName || '用户',
    email: user.email || '',
    gender: 'male',
    birthDate: '1995-01-01',
    height: 175,
    initialWeight: 70,
    waist: 80,
    neck: 38,
    activityLevel: 'moderate',
    goalType: 'lose_weight',
    targetWeight: 65,
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    try {
      const profile: UserProfile = {
        ...formData as UserProfile,
        createdAt: new Date().toISOString(),
      };
      await saveProfile(user.uid, profile);
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-500">
                <User className="h-5 w-5" />
                <span className="text-sm font-bold uppercase tracking-wider">第一步</span>
              </div>
              <h2 className="text-3xl font-bold text-zinc-900">基本信息</h2>
              <p className="text-zinc-500">让我们先了解一下你的基本情况</p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-sm font-bold text-zinc-400">性别</label>
                <div className="mt-3 flex gap-3">
                  {(['male', 'female'] as Gender[]).map(g => (
                    <button
                      key={g}
                      onClick={() => setFormData({ ...formData, gender: g })}
                      className={`flex-1 rounded-2xl border-2 py-4 font-bold transition-all ${
                        formData.gender === g 
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.1)]' 
                          : 'border-zinc-100 text-zinc-400 hover:border-zinc-200'
                      }`}
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-bold text-zinc-400">出生日期</label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                  className="mt-3 block w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-medium outline-none transition-all focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
            </div>
          </motion.div>
        );
      case 2:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-500">
                <Ruler className="h-5 w-5" />
                <span className="text-sm font-bold uppercase tracking-wider">第二步</span>
              </div>
              <h2 className="text-3xl font-bold text-zinc-900">身体指标</h2>
              <p className="text-zinc-500">这些数据将用于计算你的基础代谢和体脂率</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400">身高 (cm)</label>
                <input
                  type="number"
                  value={formData.height}
                  onChange={e => setFormData({ ...formData, height: Number(e.target.value) })}
                  className="w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-bold outline-none focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400">当前体重 (kg)</label>
                <input
                  type="number"
                  value={formData.initialWeight}
                  onChange={e => setFormData({ ...formData, initialWeight: Number(e.target.value) })}
                  className="w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-bold outline-none focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400">腰围 (cm)</label>
                <input
                  type="number"
                  value={formData.waist}
                  onChange={e => setFormData({ ...formData, waist: Number(e.target.value) })}
                  className="w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-bold outline-none focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400">颈围 (cm)</label>
                <input
                  type="number"
                  value={formData.neck}
                  onChange={e => setFormData({ ...formData, neck: Number(e.target.value) })}
                  className="w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-bold outline-none focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
            </div>
          </motion.div>
        );
      case 3:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-500">
                <Target className="h-5 w-5" />
                <span className="text-sm font-bold uppercase tracking-wider">第三步</span>
              </div>
              <h2 className="text-3xl font-bold text-zinc-900">目标与活动</h2>
              <p className="text-zinc-500">设定你的目标，我们将为你生成专属计划</p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-zinc-400">日常活动水平</label>
                <select
                  value={formData.activityLevel}
                  onChange={e => setFormData({ ...formData, activityLevel: e.target.value as ActivityLevel })}
                  className="mt-3 block w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-medium outline-none focus:border-emerald-500/50 focus:bg-white"
                >
                  {Object.entries(ACTIVITY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400">你的目标</label>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {Object.entries(GOAL_LABELS).map(([val, label]) => (
                    <button
                      key={val}
                      onClick={() => setFormData({ ...formData, goalType: val as GoalType })}
                      className={`rounded-2xl border-2 py-4 text-sm font-bold transition-all ${
                        formData.goalType === val 
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.1)]' 
                          : 'border-zinc-100 text-zinc-400 hover:border-zinc-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400">目标体重 (kg)</label>
                <input
                  type="number"
                  value={formData.targetWeight}
                  onChange={e => setFormData({ ...formData, targetWeight: Number(e.target.value) })}
                  className="mt-3 block w-full rounded-2xl border-2 border-zinc-100 bg-zinc-50/50 px-6 py-4 font-bold outline-none focus:border-emerald-500/50 focus:bg-white"
                />
              </div>
            </div>
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className={`h-1.5 w-8 rounded-full transition-all duration-500 ${
                  i === step ? 'w-12 bg-emerald-500' : i < step ? 'bg-emerald-200' : 'bg-zinc-200'
                }`}
              />
            ))}
          </div>
        </div>

        <motion.div
          layout
          className="overflow-hidden rounded-[2.5rem] bg-white p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)]"
        >
          <AnimatePresence mode="wait">
            {renderStep()}
          </AnimatePresence>

          <div className="mt-12 flex gap-4">
            {step > 1 && (
              <button
                onClick={prevStep}
                className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-zinc-100 text-zinc-400 transition-all hover:bg-zinc-50"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            <button
              onClick={step === 3 ? handleSubmit : nextStep}
              className="flex flex-1 items-center justify-center gap-3 rounded-2xl bg-emerald-600 h-16 text-lg font-bold text-white shadow-[0_10px_30px_rgba(16,185,129,0.3)] transition-all hover:bg-emerald-500 active:scale-95"
            >
              {step === 3 ? (
                <>
                  <Check className="h-6 w-6" />
                  开启健康之旅
                </>
              ) : (
                <>
                  继续
                  <ChevronRight className="h-6 w-6" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
