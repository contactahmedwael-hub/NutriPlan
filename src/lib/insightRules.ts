import type { FoodEntry, UserNutritionProfile, WeightCheckIn } from "./store";
import { dailyTotals, weightTrendSlope } from "./analytics";

export type RecommendedAction = { id: string; severity: "info" | "caution"; message: string; action: "planner-lighter" | "planner-protein" | "apply-calories" | "seek-support" | "hydrate" | "none"; proposedCalories?: number };

export function buildInsightRules(input: { entries: FoodEntry[]; profile: UserNutritionProfile | null; targetCalories: number; targetProtein: number; weightCheckIns: WeightCheckIn[]; hydrationMl: number; now?: Date }): RecommendedAction[] {
  const now = input.now || new Date();
  const totals = dailyTotals(input.entries, 7, now);
  const actions: RecommendedAction[] = [];
  let lowStreak = 0;
  for (let i = totals.length - 1; i >= 0; i -= 1) { if (!totals[i].count || totals[i].calories >= input.targetCalories * 0.5) break; lowStreak += 1; }
  let overGoalStreak = 0;
  for (let i = totals.length - 1; i >= 0; i -= 1) { if (!totals[i].count || totals[i].calories <= input.targetCalories) break; overGoalStreak += 1; }
  if (lowStreak < 5 && overGoalStreak >= 3) actions.push({ id: "over-goal", severity: "info", message: "Your logged calories have been above your estimate for three days in a row. You could explore lighter recipe ideas.", action: "planner-lighter" });

  const logged = totals.filter((day) => day.count > 0);
  if (logged.length >= 3 && logged.filter((day) => day.protein < input.targetProtein).length > logged.length / 2) actions.push({ id: "protein", severity: "info", message: "Protein has been below your target on most logged days this week. Try a protein rich recipe idea.", action: "planner-protein" });

  if (input.hydrationMl < 1500) actions.push({ id: "hydration", severity: "info", message: "You have logged less than 1.5 L of water today. If appropriate for you, remember to drink and log water.", action: "hydrate" });

  if (lowStreak >= 5) actions.push({ id: "low-intake-support", severity: "caution", message: "Your logged intake has been far below your estimate for five or more days. Please consider speaking with a registered dietitian or doctor. NutriPlan will pause deficit suggestions.", action: "seek-support" });

  const profile = input.profile;
  if (profile && profile.age >= 20 && lowStreak < 5 && input.weightCheckIns.length >= 3) {
    const slope = weightTrendSlope(input.weightCheckIns.slice(-4));
    const movingAway = (profile.goal === "lose" && slope > 0.05) || ((profile.goal === "gain" || profile.goal === "gain_weight" || profile.goal === "gain_muscle") && slope < -0.05);
    if (movingAway) actions.push({ id: "weight-target", severity: "caution", message: "Your recent weight trend may be moving away from your selected goal. Review this small calorie adjustment before applying it.", action: "apply-calories", proposedCalories: Math.max(1200, input.targetCalories + (profile.goal === "lose" ? -100 : 100)) });
  }
  return actions;
}

export function hydrationReminderKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
