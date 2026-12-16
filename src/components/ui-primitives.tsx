import type { ReactNode } from "react";
import type { Meal } from "../lib/mealdb";
import type { UserNutritionProfile } from "../lib/store";

export function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    leaf: <><path d="M20 4c-8 0-14 4-14 11a5 5 0 0 0 5 5c7 0 10-6 9-16Z"/><path d="M4 21c2-5 6-8 11-11"/></>,
    meals: <><path d="M3 2v7a3 3 0 0 0 6 0V2M6 2v20M18 2v20m0-20c-4 4-4 9 0 11"/></>,
    insights: <><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-8"/></>,
    log: <><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4.5h6M9 10h6M9 14h6M9 18h3"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    chevron: <path d="m6 9 6 6 6-6"/>,
    flame: <path d="M12 22c4.5 0 7-3.2 7-7.1 0-3.2-1.8-5.3-4.2-7.7-.1 2.4-1.3 3.4-2.2 3.9C12.5 7.4 10.5 4 8 2c.4 4-3 6.5-3 12.5C5 18.6 7.8 22 12 22Z"/>,
    fork: <><path d="M4 2v6a3 3 0 0 0 6 0V2M7 2v20M17 2v20m0-20c-4 4-4 9 0 11"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    close: <path d="m18 6-12 12M6 6l12 12"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    minus: <path d="M5 12h14"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m4 4v7m6-7v7"/></>,
    apple: <><path d="M12 7c0-3 2-5 5-5M12 7c-2-2-6-2-8 1-3 5 1 14 5 14 2 0 2-1 3-1s2 1 4 1c3 0 6-6 5-10-1-4-5-6-9-5Z"/><path d="M12 7c1-2 2-3 4-4"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM4 18a2.5 2.5 0 0 1 2.5-2.5H20"/></>,
    meat: <><path d="M7.2 7.2c2.8-2.8 7.2-3.5 10.7-1.1l1.1 1.1c2.4 3.5 1.7 7.9-1.1 10.7-2.7 2.7-6.8 2.7-9.4 0l-1.3-1.3c-2.7-2.6-2.7-6.7 0-9.4Z"/><path d="m7.3 16.7-2 2a2.1 2.1 0 0 1-3-3l2-2M16.7 7.3l2-2a2.1 2.1 0 1 1 3 3l-2 2"/></>,
    dessert: <><path d="M5 11h14l-1 9H6l-1-9ZM4 11l2-3h12l2 3M8 8V5h8v3M9 4V2m3 2V2m3 2V2"/><path d="M9 14h.01M12 14h.01M15 14h.01"/></>,
    pasta: <><path d="M3 12h18c0 5-4 9-9 9s-9-4-9-9ZM2 12h20M6 8l-1-3m6 3V3m5 5 1-3"/></>,
    fish: <><path d="M3 12s3.2-5 9-5c4.2 0 6.7 2.5 9 5-2.3 2.5-4.8 5-9 5-5.8 0-9-5-9-5Z"/><path d="m3 12-2-3v6l2-3Zm9-2h.01"/></>,
    carrot: <><path d="m5 8 11 11c1.5-3 2.7-6.7 4-13-6.3 1.3-10 2.5-13 4Z"/><path d="M7 10 4 7m6 1-1-4m7 11 3 3"/></>,
    sprout: <><path d="M12 21v-9m0 3c-5 0-8-2.5-8-7 5 0 8 2 8 7Zm0-4c0-4 2.8-7 8-7 0 4.5-2.8 7-8 7Z"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
    play: <path d="m8 5 11 7-11 7V5Z"/>,
    video: <><rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.sparkle}</svg>;
}

export function sameDay(a: string, b: Date) {
  const date = new Date(a);
  return date.getFullYear() === b.getFullYear() && date.getMonth() === b.getMonth() && date.getDate() === b.getDate();
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

export function formatNutrition(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(Number.isFinite(value) ? value : 0);
}

export type Category = { strCategory: string; strCategoryThumb: string; strCategoryDescription: string };

export type PlannerResult = { meal: Meal; matchedIngredients: string[]; goalFit: string; fitType: "match" | "consider" | "neutral" };

export type DailyTargets = { calories: number; protein: number; proteinMin: number; proteinMax: number; carbs: number; fat: number; fiber: number; sodiumMin: number; sodiumMax: number; bmi: number | null };

export const DEFAULT_TARGETS: DailyTargets = { calories: 2000, protein: 50, proteinMin: 50, proteinMax: 50, carbs: 250, fat: 65, fiber: 28, sodiumMin: 1500, sodiumMax: 2300, bmi: null };

export function getDailyTargets(profile: UserNutritionProfile | null): DailyTargets {
  if (!profile) return DEFAULT_TARGETS;
  const { age, sex, heightCm, weightKg, activity, goal } = profile;
  const under20 = age < 20;
  const adolescent = age < 19;
  const activityFactor = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 }[activity];
  const heightM = heightCm / 100;
  const sexAdjustment = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  const restingCalories = 10 * weightKg + 6.25 * heightCm - 5 * age + sexAdjustment;
  const adolescentEnergy = (forSex: "male" | "female") => {
    const pa = forSex === "male"
      ? { sedentary: 1, light: 1.13, moderate: 1.26, high: 1.42 }[activity]
      : { sedentary: 1, light: 1.16, moderate: 1.31, high: 1.56 }[activity];
    return forSex === "male"
      ? 88.5 - 61.9 * age + pa * (26.7 * weightKg + 903 * heightM) + 25
      : 135.3 - 30.8 * age + pa * (10 * weightKg + 934 * heightM) + 25;
  };
  const maintenanceCalories = adolescent
    ? sex === "male" ? adolescentEnergy("male") : sex === "female" ? adolescentEnergy("female") : (adolescentEnergy("male") + adolescentEnergy("female")) / 2
    : restingCalories * activityFactor;
  const bmi = weightKg / ((heightCm / 100) ** 2);
  const adjustment = !under20 && goal === "lose" && bmi >= 18.5
    ? -Math.min(300, maintenanceCalories * 0.1)
    : !under20 && goal === "gain_muscle"
      ? Math.min(200, maintenanceCalories * 0.05)
      : !under20 && (goal === "gain_weight" || goal === "gain")
        ? Math.min(300, maintenanceCalories * 0.1)
        : 0;
  const baseCalories = Math.round((adolescent ? maintenanceCalories : Math.max(restingCalories, maintenanceCalories + adjustment)) / 50) * 50;
  const calories = Math.max(1200, baseCalories + (age >= 20 ? profile.calorieTargetAdjustment || 0 : 0));
  const trainingDays = profile.resistanceTrainingDaysPerWeek ?? 0;
  const proteinRange = adolescent ? [0.85, 0.95] : under20 ? [0.8, 0.8] : goal === "gain_muscle" ? [trainingDays > 0 ? 1.6 : 1.4, 2.0] : goal === "performance" ? [1.4, 1.8] : [0.8, 0.8];
  const proteinFactor = adolescent ? (age <= 13 ? 0.95 : 0.85) : under20 ? 0.8 : goal === "gain_muscle" ? (trainingDays >= 3 ? 1.8 : trainingDays > 0 ? 1.6 : 1.4) : goal === "performance" ? 1.4 : 0.8;
  const proteinMin = Math.round(weightKg * proteinRange[0]);
  const proteinMax = Math.round(weightKg * proteinRange[1]);
  const protein = Math.min(weightKg * proteinFactor, calories * 0.35 / 4);
  const fatCalories = calories * (!under20 && goal === "performance" ? 0.25 : 0.3);
  const fiber = adolescent
    ? age <= 13 ? (sex === "male" ? 31 : sex === "female" ? 26 : 29) : (sex === "male" ? 38 : sex === "female" ? 26 : 32)
    : sex === "male" ? (age > 50 ? 30 : 38) : sex === "female" ? (age > 50 ? 21 : 25) : 28;
  const sodiumMin = age < 14 ? 1200 : 1500;
  const sodiumMax = age < 14 ? 1800 : 2300;
  const proteinCap = Math.round(calories * 0.35 / 4);
  return {
    calories,
    protein: Math.round(protein),
    proteinMin: Math.min(proteinMin, proteinCap),
    proteinMax: Math.min(proteinMax, proteinCap),
    carbs: Math.round(Math.max(0, (calories - protein * 4 - fatCalories) / 4)),
    fat: Math.round(fatCalories / 9),
    fiber,
    sodiumMin,
    sodiumMax,
    bmi,
  };
}

export function getBmiCategory(bmi: number, age: number) {
  if (age < 20) return "BMI-for-age percentile is needed under 20";
  if (bmi < 18.5) return "Underweight range";
  if (bmi < 25) return "Healthy weight range";
  if (bmi < 30) return "Overweight range";
  return "Obesity range";
}

export function getGoalDescription(profile: UserNutritionProfile, bmi: number) {
  if (profile.age < 20) return "For ages 13–18, this uses a growth-aware energy estimate; age 19 uses an adult energy equation. No intentional weight-loss deficit or weight-gain surplus is applied under 20. BMI must be interpreted on a sex- and age-specific growth chart.";
  if (profile.goal === "lose" && bmi < 18.5) return "Your BMI is below the usual adult screening range, so this estimate does not apply a calorie deficit. Consider discussing weight goals with a health professional.";
  if (profile.goal === "lose") return "A modest calorie reduction is estimated for gradual fat loss. BMI is shown for context and does not diagnose body fat.";
  if (profile.goal === "gain_muscle") return `A modest estimated surplus and your resistance-training frequency shape this plan. Adult exercising guidance commonly uses 1.4–2.0 g protein/kg/day; the target range is capped by the estimated energy budget. BMI cannot distinguish muscle from fat.${(profile.resistanceTrainingDaysPerWeek ?? 0) < 2 ? " A nutrition target alone will not build muscle; progressive resistance training is also needed." : ""}${bmi >= 25 ? " Treat BMI as screening context only." : ""}`;
  if (profile.goal === "gain_weight" || profile.goal === "gain") return `A modest calorie surplus is estimated for gradual weight gain.${bmi >= 25 ? " Your BMI is above the standard screening range; consider discussing intentional weight gain with a health professional." : ""}`;
  if (profile.goal === "performance") return "Calories stay near estimated maintenance, with more of the energy budget assigned to carbohydrates and protein for active training.";
  return "Calories are estimated around maintenance. Your BMI is a screening measure and does not select a goal for you.";
}

export function getGoalLabel(goal: UserNutritionProfile["goal"]) {
  if (goal === "lose") return "Reduce body fat gradually";
  if (goal === "gain_muscle") return "Build muscle";
  if (goal === "gain_weight" || goal === "gain") return "Gain weight gradually";
  if (goal === "performance") return "Support active training";
  return "Maintain weight";
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="np-empty-state"><div className="np-empty-orb"><Icon name="apple" size={25} /></div><strong>{title}</strong><p>{text}</p>{action}</div>;
}