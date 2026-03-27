export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose_weight' | 'gain_muscle' | 'maintain' | 'shape';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const GENDER_LABELS: Record<Gender, string> = {
  male: '男',
  female: '女',
  other: '其他'
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: '久坐（办公室工作，极少运动）',
  light: '轻度（每周运动1-3天）',
  moderate: '中度（每周运动3-5天）',
  active: '活跃（每周运动6-7天）',
  very_active: '极度活跃（体力工作，每日高强度训练）'
};

export const GOAL_LABELS: Record<GoalType, string> = {
  lose_weight: '减脂',
  gain_muscle: '增肌',
  maintain: '维持体重',
  shape: '塑形'
};

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐'
};

export interface ExercisePreset {
  name: string;
  caloriesPerMinute: number;
}

export const EXERCISE_PRESETS: ExercisePreset[] = [
  { name: '跑步 (慢速)', caloriesPerMinute: 8 },
  { name: '跑步 (中速)', caloriesPerMinute: 11 },
  { name: '跑步 (快速)', caloriesPerMinute: 15 },
  { name: '步行 (散步)', caloriesPerMinute: 3 },
  { name: '快走', caloriesPerMinute: 5 },
  { name: '骑行 (休闲)', caloriesPerMinute: 6 },
  { name: '骑行 (高强度)', caloriesPerMinute: 10 },
  { name: '游泳', caloriesPerMinute: 9 },
  { name: '力量训练 (中等)', caloriesPerMinute: 5 },
  { name: '力量训练 (高强度)', caloriesPerMinute: 8 },
  { name: 'HIIT 高强度间歇', caloriesPerMinute: 12 },
  { name: '瑜伽/拉伸', caloriesPerMinute: 3 },
  { name: '跳绳', caloriesPerMinute: 13 },
  { name: '篮球', caloriesPerMinute: 8 },
  { name: '足球', caloriesPerMinute: 9 },
  { name: '羽毛球', caloriesPerMinute: 6 },
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  gender: Gender;
  birthDate: string;
  height: number;
  initialWeight: number;
  waist: number;
  neck: number;
  hip?: number;
  activityLevel: ActivityLevel;
  targetWeight?: number;
  targetBodyFat?: number;
  targetDate?: string;
  goalType?: GoalType;
  currentWeight?: number;
  createdAt: string;
}

export interface WeightLog {
  id?: string;
  uid: string;
  weight: number;
  date: string;
  createdAt: string;
}

export interface FoodLog {
  id?: string;
  uid: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  mealType: MealType;
  createdAt: string;
  imageUrl?: string;
}

export interface ExerciseLog {
  id?: string;
  uid: string;
  exerciseName: string;
  calories: number;
  duration: number;
  date: string;
  createdAt: string;
}

export interface ChatMessage {
  id?: string;
  uid: string;
  role: 'user' | 'model';
  text: string;
  createdAt: string;
}

export interface HealthMetrics {
  bmi: number;
  bmr: number;
  tdee: number;
  bodyFat: number;
  idealWeightRange: { min: number; max: number };
  dailyCalorieTarget: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
}
