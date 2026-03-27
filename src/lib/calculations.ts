import { UserProfile, HealthMetrics, ActivityLevel, Gender, GoalType } from '../types';

export function calculateAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function calculateMetrics(user: UserProfile, currentWeight?: number): HealthMetrics {
  const weight = currentWeight || user.initialWeight;
  const height = user.height;
  const age = calculateAge(user.birthDate);
  const gender = user.gender;

  // BMI
  const bmi = weight / Math.pow(height / 100, 2);

  // BMR (Mifflin-St Jeor)
  let bmr = (10 * weight) + (6.25 * height) - (5 * age);
  if (gender === 'male') {
    bmr += 5;
  } else {
    bmr -= 161;
  }

  // TDEE
  const activityFactors: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  const tdee = bmr * activityFactors[user.activityLevel];

  // Body Fat (US Navy)
  let bodyFat = 0;
  const log10 = Math.log10;
  if (gender === 'male') {
    bodyFat = 495 / (1.0324 - 0.19077 * log10(user.waist - user.neck) + 0.15456 * log10(height)) - 450;
  } else if (user.hip) {
    bodyFat = 495 / (1.29579 - 0.35004 * log10(user.waist + user.hip - user.neck) + 0.221 * log10(height)) - 450;
  }

  // Ideal Weight Range (WHO BMI 18.5 - 24.9)
  const idealWeightRange = {
    min: 18.5 * Math.pow(height / 100, 2),
    max: 24.9 * Math.pow(height / 100, 2),
  };

  // Daily Calorie Target based on Goal
  let dailyCalorieTarget = tdee;
  if (user.goalType === 'lose_weight') {
    dailyCalorieTarget -= 500; // Standard 500kcal deficit
  } else if (user.goalType === 'gain_muscle') {
    dailyCalorieTarget += 300; // Standard 300kcal surplus
  }

  // Macros (Protein: 2g/kg, Fat: 25%, Carbs: rest)
  const protein = weight * 2; // 2g per kg
  const fat = (dailyCalorieTarget * 0.25) / 9; // 25% of calories from fat
  const carbs = (dailyCalorieTarget - (protein * 4) - (fat * 9)) / 4;

  return {
    bmi,
    bmr,
    tdee,
    bodyFat,
    idealWeightRange,
    dailyCalorieTarget,
    macros: {
      protein,
      carbs,
      fat,
    },
  };
}
