import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ChatMessage } from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, query, where, orderBy, limit, onSnapshot, getDocs, deleteDoc } from 'firebase/firestore';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, Loader2, Bot, User, Sparkles, Zap, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

import { toast } from 'sonner';

interface AICoachProps {
  profile: UserProfile;
}

export default function AICoach({ profile }: AICoachProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'chatMessages'),
      where('uid', '==', profile.uid),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'chatMessages');
    });
    return () => unsubscribe();
  }, [profile.uid]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    const userText = inputText.trim();
    setInputText('');
    setLoading(true);

    try {
      // 1. Save user message
      const userMsg: ChatMessage = {
        uid: profile.uid,
        role: 'user',
        text: userText,
        createdAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'chatMessages'), userMsg);

      // 2. Call Gemini
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      
      // Prepare history (last 10 messages)
      const history = messages.slice(-10).map(m => ({
        role: m.role === 'user' ? 'user' : 'model' as 'user' | 'model',
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...history,
          { role: 'user', parts: [{ text: userText }] }
        ],
        config: {
          systemInstruction: `你是一位专业的健康与体重管理教练。
            用户信息:
            - 姓名: ${profile.displayName}
            - 性别: ${profile.gender}
            - 身高: ${profile.height}cm
            - 初始体重: ${profile.initialWeight}kg
            - 目标: ${profile.goalType}
            - 目标体重: ${profile.targetWeight}kg
            - 活动水平: ${profile.activityLevel}

            请提供科学、鼓励且具有可操作性的建议。
            始终将用户的健康和安全放在首位。
            如果用户询问医疗建议，请提醒他们咨询医生。
            请使用中文回答。`,
        }
      });

      const aiText = response.text || "抱歉，我无法处理该请求。请稍后再试。";

      // 3. Save AI response
      const aiMsg: ChatMessage = {
        uid: profile.uid,
        role: 'model',
        text: aiText,
        createdAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'chatMessages'), aiMsg);

    } catch (error) {
      console.error("Gemini Error:", error);
      handleFirestoreError(error, OperationType.WRITE, 'chatMessages');
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "如何科学地减重？",
    "高蛋白晚餐推荐？",
    "为什么体重会进入平台期？",
    "运动后应该吃什么？"
  ];

  const handleClearHistory = async () => {
    if (!window.confirm('确定要清空聊天记录吗？')) return;
    try {
      const q = query(collection(db, 'chatMessages'), where('uid', '==', profile.uid));
      const snap = await getDocs(q);
      const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
      await Promise.all(deletePromises);
      toast.info('聊天记录已清空');
    } catch (error) {
      console.error("Error clearing history:", error);
      toast.error('清空失败');
    }
  };

  return (
    <div className="flex h-[calc(100vh-14rem)] flex-col space-y-6 pb-24 lg:pb-0">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight text-zinc-900">AI 教练</h2>
          <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">由 Gemini 提供科学建议</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleClearHistory}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 hover:bg-red-50 hover:text-red-500 transition-all"
            title="清空记录"
          >
            <Trash2 className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-emerald-700">
            <Sparkles className="h-3 w-3" />
            在线
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden rounded-[2.5rem] border border-zinc-100 bg-white shadow-sm flex flex-col">
        {/* Messages Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-8">
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-[2rem] bg-emerald-50 p-10 text-emerald-600 shadow-xl shadow-emerald-50"
              >
                <Bot className="h-16 w-16" />
              </motion.div>
              <div className="max-w-xs space-y-3">
                <h3 className="text-2xl font-black text-zinc-900">你好, {profile.displayName}!</h3>
                <p className="text-sm font-bold text-zinc-400 leading-relaxed">
                  我是你的 AI 健康教练。你可以问我关于饮食、运动或体重管理的任何问题。
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 mt-4">
                {quickQuestions.map(q => (
                  <button 
                    key={q}
                    onClick={() => setInputText(q)}
                    className="rounded-2xl border border-zinc-100 bg-zinc-50 px-5 py-3 text-xs font-bold text-zinc-500 hover:bg-zinc-100 transition-all active:scale-95"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={cn(
                  "flex w-full gap-4",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm",
                  msg.role === 'user' ? "bg-zinc-900 text-white" : "bg-emerald-50 text-emerald-600"
                )}>
                  {msg.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                </div>
                <div className={cn(
                  "max-w-[85%] rounded-[1.5rem] px-6 py-4 text-sm font-medium shadow-sm leading-relaxed",
                  msg.role === 'user' 
                    ? "bg-emerald-600 text-white rounded-tr-none" 
                    : "bg-zinc-50 text-zinc-900 border border-zinc-100 rounded-tl-none"
                )}>
                  {msg.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex w-full gap-4"
            >
              <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                <Bot className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-3 rounded-[1.5rem] bg-zinc-50 px-6 py-4 text-sm font-bold text-zinc-400 border border-zinc-100 rounded-tl-none">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>思考中...</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input Area */}
        <form onSubmit={handleSendMessage} className="border-t border-zinc-100 p-6 bg-zinc-50/30">
          <div className="flex gap-3">
            <input
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder="向教练提问..."
              className="flex-1 rounded-2xl border-zinc-100 bg-white px-6 py-4 text-sm font-bold focus:border-emerald-500 focus:ring-emerald-500 shadow-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xl shadow-emerald-100 transition-all hover:bg-emerald-700 active:scale-90 disabled:opacity-50"
            >
              <Send className="h-6 w-6" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
