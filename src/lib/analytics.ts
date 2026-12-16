import type { FoodEntry, WeightCheckIn } from "./store";

// Example: movingAverage([7, 14, 21], 2) returns [7, 10.5, 17.5].
// Example: macroBalance({ protein: 25, carbs: 50, fat: 10 }) returns an energy split of 20/40/40 percent.

export type DailyTotal = { date: string; calories: number; protein: number; carbs: number; fat: number; count: number };

export function dailyTotals(entries: FoodEntry[], days = 7, now = new Date()): DailyTotal[] {
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - offset - 1));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const matched = entries.filter((entry) => { const value = new Date(entry.loggedAt); return value.getFullYear() === date.getFullYear() && value.getMonth() === date.getMonth() && value.getDate() === date.getDate(); });
    return matched.reduce<DailyTotal>((sum, entry) => ({ date: key, calories: sum.calories + entry.calories, protein: sum.protein + entry.protein, carbs: sum.carbs + entry.carbs, fat: sum.fat + entry.fat, count: sum.count + 1 }), { date: key, calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 });
  });
}

export function movingAverage(values: number[], window = 7): number[] {
  return values.map((_, index) => { const range = values.slice(Math.max(0, index - window + 1), index + 1); return range.reduce((sum, value) => sum + value, 0) / range.length; });
}

export function goalAdherenceScore(days: DailyTotal[], calorieGoal: number): number {
  const logged = days.filter((day) => day.count > 0);
  if (!logged.length || calorieGoal <= 0) return 0;
  return Math.round(logged.filter((day) => day.calories >= calorieGoal * 0.9 && day.calories <= calorieGoal * 1.1).length / logged.length * 100);
}

export function macroBalance(totals: Pick<DailyTotal, "protein" | "carbs" | "fat">) {
  const kcal = totals.protein * 4 + totals.carbs * 4 + totals.fat * 9;
  return kcal ? { protein: totals.protein * 4 / kcal, carbs: totals.carbs * 4 / kcal, fat: totals.fat * 9 / kcal } : { protein: 0, carbs: 0, fat: 0 };
}

export function weightTrendSlope(checkIns: WeightCheckIn[]): number {
  if (checkIns.length < 2) return 0;
  const ordered = [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
  const x = ordered.map((entry) => new Date(`${entry.date}T12:00:00`).getTime() / 86400000);
  const y = ordered.map((entry) => entry.weightKg);
  const meanX = x.reduce((a, b) => a + b, 0) / x.length;
  const meanY = y.reduce((a, b) => a + b, 0) / y.length;
  const denominator = x.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
  return denominator ? x.reduce((sum, value, index) => sum + (value - meanX) * (y[index] - meanY), 0) / denominator : 0;
}

export function currentStreak(days: DailyTotal[], goal: number): number {
  let streak = 0;
  for (let index = days.length - 1; index >= 0; index -= 1) {
    if (!days[index].count || days[index].calories < goal * 0.9 || days[index].calories > goal * 1.1) break;
    streak += 1;
  }
  return streak;
}

export type ProteinWeightCorrelation = { correlation: number; intervals: number; averageProtein: number; averageWeightChangePerWeek: number };

// Compares average logged protein between sequential check-ins with the weight-change rate.
// Three intervals with at least three logged days each are required to avoid reporting a
// mathematically computable but misleading coefficient from a tiny sample.
export function proteinWeightCorrelation(entries: FoodEntry[], checkIns: WeightCheckIn[]): ProteinWeightCorrelation | null {
  const ordered = [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
  const pairs: { protein: number; weightChangePerWeek: number }[] = [];
  const localKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  for (let index = 1; index < ordered.length; index += 1) {
    const previous = ordered[index - 1];
    const current = ordered[index];
    const start = new Date(`${previous.date}T00:00:00`);
    const end = new Date(`${current.date}T00:00:00`);
    const elapsedDays = (end.getTime() - start.getTime()) / 86400000;
    if (elapsedDays < 7) continue;
    const daily = new Map<string, number>();
    for (const entry of entries) {
      const key = localKey(new Date(entry.loggedAt));
      if (key > previous.date && key <= current.date) daily.set(key, (daily.get(key) || 0) + entry.protein);
    }
    if (daily.size < 3) continue;
    pairs.push({ protein: [...daily.values()].reduce((sum, value) => sum + value, 0) / daily.size, weightChangePerWeek: (current.weightKg - previous.weightKg) / elapsedDays * 7 });
  }
  if (pairs.length < 3) return null;
  const meanProtein = pairs.reduce((sum, pair) => sum + pair.protein, 0) / pairs.length;
  const meanWeight = pairs.reduce((sum, pair) => sum + pair.weightChangePerWeek, 0) / pairs.length;
  const covariance = pairs.reduce((sum, pair) => sum + (pair.protein - meanProtein) * (pair.weightChangePerWeek - meanWeight), 0);
  const varianceProtein = pairs.reduce((sum, pair) => sum + (pair.protein - meanProtein) ** 2, 0);
  const varianceWeight = pairs.reduce((sum, pair) => sum + (pair.weightChangePerWeek - meanWeight) ** 2, 0);
  if (!varianceProtein || !varianceWeight) return null;
  return { correlation: covariance / Math.sqrt(varianceProtein * varianceWeight), intervals: pairs.length, averageProtein: meanProtein, averageWeightChangePerWeek: meanWeight };
}
