import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, FoodLog, MealType } from '../types';
import { getFoodLogs, addFoodLog, deleteLog, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Utensils, 
  Plus, 
  Trash2, 
  History, 
  Flame, 
  Camera, 
  X, 
  Loader2,
  CheckCircle2,
  Scan
} from 'lucide-react';
import { formatDate, cn } from '../lib/utils';
import { GoogleGenAI } from "@google/genai";

import { toast } from 'sonner';

interface LogFoodProps {
  profile: UserProfile;
}

export default function LogFood({ profile }: LogFoodProps) {
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [date, setDate] = useState<string>(formatDate(new Date()));
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Camera & AI Scanning State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getFoodLogs(profile.uid, date);
        // Sort in memory: descending by createdAt
        data.sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setLogs(data);
      } catch (error) {
        console.error("Error fetching food logs:", error);
      }
    };
    
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [profile.uid, date]);

  const startCamera = async () => {
    setIsCameraOpen(true);
    setCapturedImage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Ensure video plays
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => console.error("Video play failed:", e));
        };
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("无法访问摄像头，请确保已授予权限并使用 HTTPS。");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const imageData = canvasRef.current.toDataURL('image/jpeg');
        setCapturedImage(imageData);
        stopCamera();
        analyzeFood(imageData);
      }
    }
  };

  const analyzeFood = async (base64Image: string) => {
    setIsScanning(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const base64Data = base64Image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "你是一个专业的营养师。请分析这张食物照片。识别食物名称，并估算其热量（kcal）、蛋白质（g）、碳水化合物（g）和脂肪（g）。请务必以 JSON 格式返回结果，不要包含任何 Markdown 代码块或额外文字。格式如下：{\"foodName\": \"食物名称\", \"calories\": 200, \"protein\": 10, \"carbs\": 20, \"fat\": 5}。确保所有数值都是纯数字类型。" },
              { inlineData: { mimeType: "image/jpeg", data: base64Data } }
            ]
          }
        ],
        config: { 
          responseMimeType: "application/json"
        }
      });

      const text = response.text;
      if (!text) throw new Error("AI 返回内容为空");
      
      const result = JSON.parse(text.trim());
      
      if (result.foodName) {
        setFoodName(result.foodName);
        setCalories(result.calories?.toString() || '0');
        setProtein(result.protein?.toString() || '0');
        setCarbs(result.carbs?.toString() || '0');
        setFat(result.fat?.toString() || '0');
      } else {
        throw new Error("AI 返回格式不正确");
      }
    } catch (error) {
      console.error("AI Analysis error:", error);
      alert("AI 识别失败，请手动输入或重试。");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName || !calories) return;

    setLoading(true);
    try {
      const log: FoodLog = {
        uid: profile.uid,
        foodName,
        calories: Number(calories),
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fat: Number(fat) || 0,
        mealType,
        date,
        createdAt: new Date().toISOString(),
      };
      await addFoodLog(log);
      toast.success('食物已添加');
      setFoodName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
      setCapturedImage(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'foodLogs');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLog('foodLogs', id);
      toast.info('记录已删除');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `foodLogs/${id}`);
    }
  };

  const totalCalories = logs.reduce((acc, log) => acc + log.calories, 0);

  return (
    <div className="space-y-10 pb-24 lg:pb-0">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">饮食记录</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">记录每一餐的营养</p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-orange-50 text-orange-600 shadow-sm">
          <Utensils className="h-7 w-7" />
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
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-zinc-900">添加食物</h3>
              <button 
                onClick={startCamera}
                className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-lg shadow-zinc-200 transition-transform active:scale-90"
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {capturedImage && (
                <div className="relative aspect-video overflow-hidden rounded-2xl border border-zinc-100">
                  <img src={capturedImage} alt="Captured" className="h-full w-full object-cover" />
                  {isScanning && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/40 backdrop-blur-sm">
                      <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                      <p className="mt-2 text-xs font-bold text-white uppercase tracking-widest">AI 识别中...</p>
                    </div>
                  )}
                  <button 
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="absolute top-2 right-2 rounded-full bg-white/20 p-1 text-white backdrop-blur-md"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">食物名称</label>
                  <input
                    type="text"
                    value={foodName}
                    onChange={e => setFoodName(e.target.value)}
                    placeholder="例如：鸡胸肉"
                    className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold focus:border-emerald-500 focus:ring-emerald-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">热量 (kcal)</label>
                    <input
                      type="number"
                      value={calories}
                      onChange={e => setCalories(e.target.value)}
                      placeholder="0"
                      className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">餐次</label>
                    <select
                      value={mealType}
                      onChange={e => setMealType(e.target.value as MealType)}
                      className="mt-2 block w-full rounded-2xl border-zinc-100 bg-zinc-50 px-5 py-4 text-sm font-bold"
                    >
                      <option value="breakfast">早餐</option>
                      <option value="lunch">午餐</option>
                      <option value="dinner">晚餐</option>
                      <option value="snack">加餐</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">蛋白质</label>
                    <input
                      type="number"
                      value={protein}
                      onChange={e => setProtein(e.target.value)}
                      className="mt-2 block w-full rounded-xl border-zinc-100 bg-zinc-50 px-3 py-3 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">碳水</label>
                    <input
                      type="number"
                      value={carbs}
                      onChange={e => setCarbs(e.target.value)}
                      className="mt-2 block w-full rounded-xl border-zinc-100 bg-zinc-50 px-3 py-3 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">脂肪</label>
                    <input
                      type="number"
                      value={fat}
                      onChange={e => setFat(e.target.value)}
                      className="mt-2 block w-full rounded-xl border-zinc-100 bg-zinc-50 px-3 py-3 text-xs font-bold"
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
                disabled={loading || isScanning}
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
                <h3 className="text-xl font-black text-zinc-900">今日饮食清单</h3>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-orange-50 px-4 py-2 text-orange-700">
                <Flame className="h-4 w-4" />
                <span className="text-sm font-black">{totalCalories} kcal</span>
              </div>
            </div>

            <div className="space-y-4">
              {logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="rounded-full bg-zinc-50 p-8 text-zinc-200">
                    <Utensils className="h-12 w-12" />
                  </div>
                  <p className="mt-6 text-sm font-bold text-zinc-400">今天还没有记录任何食物</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="group flex items-center gap-4 rounded-[2rem] bg-zinc-50 p-5 transition-all hover:bg-zinc-100">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Utensils className="h-6 w-6 text-orange-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-black text-zinc-900">{log.foodName}</p>
                        <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-zinc-400 shadow-sm">
                          {log.mealType === 'breakfast' ? '早餐' : log.mealType === 'lunch' ? '午餐' : log.mealType === 'dinner' ? '晚餐' : '加餐'}
                        </span>
                      </div>
                      <div className="mt-1 flex gap-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        <span>蛋白质 {log.protein}g</span>
                        <span>碳水 {log.carbs}g</span>
                        <span>脂肪 {log.fat}g</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-lg font-black text-zinc-900">{log.calories} <span className="text-[10px] text-zinc-400">kcal</span></p>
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

      {/* Camera Modal */}
      <AnimatePresence>
        {isCameraOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-900/90 backdrop-blur-xl p-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-lg overflow-hidden rounded-[3rem] bg-zinc-900 shadow-2xl"
            >
              <div className="relative aspect-[3/4] bg-black">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 border-[2px] border-white/20 pointer-events-none">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-emerald-500/50 rounded-3xl">
                     <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-500 rounded-tl-lg" />
                     <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-500 rounded-tr-lg" />
                     <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-500 rounded-bl-lg" />
                     <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-500 rounded-br-lg" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-around p-10">
                <button 
                  onClick={stopCamera}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  <X className="h-6 w-6" />
                </button>
                <button 
                  onClick={capturePhoto}
                  className="group relative flex h-20 w-20 items-center justify-center rounded-full bg-white p-1"
                >
                  <div className="h-full w-full rounded-full border-4 border-zinc-900" />
                  <div className="absolute inset-2 rounded-full bg-zinc-900 transition-transform group-active:scale-90" />
                </button>
                <div className="w-14" /> {/* Spacer */}
              </div>

              <canvas ref={canvasRef} className="hidden" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
