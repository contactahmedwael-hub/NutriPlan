"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { addFoodEntry, addWeightCheckIn, clearFoodLog, removeFoodEntry, setUserProfile, type AppDispatch, type FoodEntry, type RootState, type UserNutritionProfile, type WeightCheckIn } from "../lib/store";
import { analyzeMeal, filterMeals, getAreasWithMeals, getCategories, getIngredients, getMeal, getMealBySlug, searchMeals, slugifyMeal, type Meal, type Nutrition } from "../lib/mealdb";

type Page = "meals" | "insights" | "foodlog";
type Category = { strCategory: string; strCategoryThumb: string; strCategoryDescription: string };
type PlannerResult = { meal: Meal; matchedIngredients: string[]; goalFit: string; fitType: "match" | "consider" | "neutral" };

function Icon({ name, size = 19 }: { name: string; size?: number }) {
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

function sameDay(a: string, b: Date) {
  const date = new Date(a);
  return date.getFullYear() === b.getFullYear() && date.getMonth() === b.getMonth() && date.getDate() === b.getDate();
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

function formatNutrition(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(Number.isFinite(value) ? value : 0);
}

type DailyTargets = { calories: number; protein: number; proteinMin: number; proteinMax: number; carbs: number; fat: number; fiber: number; sodiumMin: number; sodiumMax: number; bmi: number | null };
const DEFAULT_TARGETS: DailyTargets = { calories: 2000, protein: 50, proteinMin: 50, proteinMax: 50, carbs: 250, fat: 65, fiber: 28, sodiumMin: 1500, sodiumMax: 2300, bmi: null };

function getDailyTargets(profile: UserNutritionProfile | null): DailyTargets {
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
  const calories = Math.round((adolescent ? maintenanceCalories : Math.max(restingCalories, maintenanceCalories + adjustment)) / 50) * 50;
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

function getBmiCategory(bmi: number, age: number) {
  if (age < 20) return "BMI-for-age percentile is needed under 20";
  if (bmi < 18.5) return "Underweight range";
  if (bmi < 25) return "Healthy weight range";
  if (bmi < 30) return "Overweight range";
  return "Obesity range";
}

function getGoalDescription(profile: UserNutritionProfile, bmi: number) {
  if (profile.age < 20) return "For ages 13–18, this uses a growth-aware energy estimate; age 19 uses an adult energy equation. No intentional weight-loss deficit or weight-gain surplus is applied under 20. BMI must be interpreted on a sex- and age-specific growth chart.";
  if (profile.goal === "lose" && bmi < 18.5) return "Your BMI is below the usual adult screening range, so this estimate does not apply a calorie deficit. Consider discussing weight goals with a health professional.";
  if (profile.goal === "lose") return "A modest calorie reduction is estimated for gradual fat loss. BMI is shown for context and does not diagnose body fat.";
  if (profile.goal === "gain_muscle") return `A modest estimated surplus and your resistance-training frequency shape this plan. Adult exercising guidance commonly uses 1.4–2.0 g protein/kg/day; the target range is capped by the estimated energy budget. BMI cannot distinguish muscle from fat.${(profile.resistanceTrainingDaysPerWeek ?? 0) < 2 ? " A nutrition target alone will not build muscle; progressive resistance training is also needed." : ""}${bmi >= 25 ? " Treat BMI as screening context only." : ""}`;
  if (profile.goal === "gain_weight" || profile.goal === "gain") return `A modest calorie surplus is estimated for gradual weight gain.${bmi >= 25 ? " Your BMI is above the standard screening range; consider discussing intentional weight gain with a health professional." : ""}`;
  if (profile.goal === "performance") return "Calories stay near estimated maintenance, with more of the energy budget assigned to carbohydrates and protein for active training.";
  return "Calories are estimated around maintenance. Your BMI is a screening measure and does not select a goal for you.";
}

function getGoalLabel(goal: UserNutritionProfile["goal"]) {
  if (goal === "lose") return "Reduce body fat gradually";
  if (goal === "gain_muscle") return "Build muscle";
  if (goal === "gain_weight" || goal === "gain") return "Gain weight gradually";
  if (goal === "performance") return "Support active training";
  return "Maintain weight";
}

function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="np-page-title"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function getRecipeSteps(instructions: string) {
  const normalized = instructions
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\s+(?=step\s*\d+\b|(?:pro\s*)?tips?\s*[:\-])/gi, "\n")
    .trim();
  if (!normalized) return [];

  let lines = normalized.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 1) lines = (normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [normalized]).map((line) => line.trim());

  const steps: string[] = [];
  let appendNextTip = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const tipHeading = line.match(/^(?:pro\s*)?tips?\s*[:\-]?\s*(.*)$/i);
    if (tipHeading) {
      const tip = tipHeading[1].trim();
      if (!tip) { appendNextTip = true; continue; }
      if (steps.length) steps[steps.length - 1] += ` Tip: ${tip}`;
      else steps.push(`Tip: ${tip}`);
      appendNextTip = false;
      continue;
    }
    if (/^(?:step\s*)?\d+\s*[.)\-:]?\s*$/i.test(line)) continue;

    const step = line
      .replace(/^step\s*\d+\s*[:.)\-]?\s*/i, "")
      .replace(/^\d+[.)\-:]\s+/, "")
      .trim();
    if (!step) continue;

    const inlineTip = step.match(/^(?:pro\s*)?tips?\s*[:\-]\s*(.+)$/i);
    if (inlineTip) {
      if (steps.length) steps[steps.length - 1] += ` Tip: ${inlineTip[1].trim()}`;
      else steps.push(`Tip: ${inlineTip[1].trim()}`);
      appendNextTip = false;
      continue;
    }
    if (appendNextTip && steps.length) steps[steps.length - 1] += ` Tip: ${step}`;
    else steps.push(step);
    appendNextTip = false;
  }
  return steps;
}

function getYouTubeVideoId(url?: string) {
  return url?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]+)/)?.[1] || "";
}

function RecipeDetailPage({ meal, nutrition, loading, servings, setServings, logMeal, back }: {
  meal: Meal; nutrition: Nutrition | null; loading: boolean; servings: number; setServings: (value: number) => void; logMeal: () => void; back: () => void;
}) {
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const ingredients = Array.from({ length: 20 }, (_, index) => ({
    name: meal[`strIngredient${index + 1}`]?.trim() || "",
    measure: meal[`strMeasure${index + 1}`]?.trim() || "",
  })).filter((item) => item.name);
  const steps = getRecipeSteps(meal.strInstructions || "");
  const videoId = getYouTubeVideoId(meal.strYoutube);
  const facts = [
    { label: "Protein", value: nutrition?.protein, unit: "g", color: "green", target: 120 },
    { label: "Carbs", value: nutrition?.carbs, unit: "g", color: "blue", target: 250 },
    { label: "Fat", value: nutrition?.fat, unit: "g", color: "violet", target: 100 },
    { label: "Fiber", value: nutrition?.fiber, unit: "g", color: "orange", target: 30 },
    { label: "Sugar", value: nutrition?.sugar, unit: "g", color: "pink", target: 50 },
  ];
  return <div className="np-page np-recipe-detail-page">
    <button className="np-detail-back" onClick={back}><Icon name="arrow" size={19} />Back to Recipes</button>
    <section className="np-detail-hero"><img src={meal.strMealThumb} alt={meal.strMeal} /><div className="np-detail-hero-shade" /><div className="np-detail-hero-copy"><div className="np-detail-badges"><span>{meal.strCategory || "Recipe"}</span>{meal.strArea && <span>{meal.strArea}</span>}</div><h2>{meal.strMeal}</h2><div className="np-detail-meta"><span><Icon name="fork" size={16} />{ingredients.length} ingredients</span><span><Icon name="flame" size={16} />{loading ? <><i className="np-inline-loader" />Estimating nutrition…</> : nutrition ? `${formatNumber(nutrition.caloriesPerServing)} cal/serving` : "Nutrition unavailable"}</span></div></div></section>
    <div className="np-detail-log-row"><div className="np-serving-control"><span>Servings</span><div className="np-serving-stepper"><button onClick={() => setServings(Math.max(0.5, servings - 0.5))} aria-label="Decrease servings"><Icon name="minus" size={15} /></button><b>{formatNutrition(servings)}</b><button onClick={() => setServings(Math.min(12, servings + 0.5))} aria-label="Increase servings"><Icon name="plus" size={15} /></button></div></div><button className="np-log-this-meal" disabled={!nutrition || loading} onClick={logMeal}>{loading ? <span className="np-inline-loader" /> : <Icon name="log" size={18} />}{loading ? "Preparing recipe…" : "Log This Meal"}</button></div>
    <div className="np-detail-columns"><div className="np-detail-primary">
      <section className="np-detail-card np-ingredients-card"><div className="np-detail-card-title"><h2><Icon name="check" size={22} />Ingredients</h2><span>{ingredients.length} items</span></div><div className="np-ingredients-grid">{ingredients.map((item, index) => <label className={`np-ingredient-check ${checkedIngredients[index] ? "checked" : ""}`} key={`${item.name}-${index}`}><input type="checkbox" checked={Boolean(checkedIngredients[index])} onChange={() => setCheckedIngredients((current) => ({ ...current, [index]: !current[index] }))} /><span className="np-check-box"><Icon name="check" size={14} /></span><span><strong>{item.measure}</strong>{item.measure ? " " : ""}{item.name}</span></label>)}</div></section>
      <section className="np-detail-card np-instructions-card"><div className="np-detail-card-title"><h2><Icon name="fork" size={22} />Instructions</h2><span>{steps.length} steps</span></div>{steps.length ? <ol className="np-recipe-steps">{steps.map((step, index) => <li key={`${index}-${step.slice(0, 20)}`}><p><strong>Step {index + 1}:</strong> {step}</p></li>)}</ol> : <p className="np-no-instructions">Instructions are not available for this recipe.</p>}</section>
      <section className="np-detail-card np-detail-video"><div className="np-detail-card-title"><h2><Icon name="video" size={22} />Video Tutorial</h2></div>{videoId ? <a className="np-video-thumbnail" href={meal.strYoutube} target="_blank" rel="noreferrer" aria-label={`Watch ${meal.strMeal} on YouTube`}><img src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`} alt={`${meal.strMeal} video thumbnail`} loading="lazy" /><span className="np-video-title-overlay"><span className="np-youtube-avatar"><Icon name="play" size={13} /></span><span><strong>{meal.strMeal} | Recipe Tutorial</strong><small>NutriPlan · YouTube</small></span></span><span className="np-video-play"><Icon name="play" size={25} /></span><span className="np-video-caption"><span className="np-youtube-mini"><Icon name="play" size={10} /></span>Watch on YouTube</span></a> : <div className="np-video-unavailable"><span><Icon name="video" size={23} /></span><strong>No video tutorial available</strong><p>There isn’t a video tutorial available for this meal yet.</p></div>}</section>
    </div><aside className={`np-detail-card np-nutrition-facts ${loading && !nutrition ? "is-loading" : ""}`}><div className="np-detail-card-title"><h2><Icon name="insights" size={22} />Nutrition Facts</h2></div><p className="np-per-serving">Nutrition totals for {formatNutrition(servings)} {servings === 1 ? "serving" : "servings"}</p><div className={`np-calorie-fact ${loading && !nutrition ? "is-loading" : ""}`}><span>Calories for selected amount</span>{loading && !nutrition ? <i className="np-calorie-spinner" role="status" aria-label="Loading calories" /> : <strong>{nutrition ? formatNutrition(nutrition.caloriesPerServing * servings) : "—"}</strong>}{nutrition && <small>{formatNutrition(nutrition.caloriesPerServing)} cal per serving</small>}</div>{facts.map((fact) => { const value = fact.value ?? 0; const amount = value * servings; const percent = Math.min(100, Math.round((amount / fact.target) * 100)); return <div className={`np-nutrient-fact ${fact.color} ${loading && !nutrition ? "is-loading" : ""}`} key={fact.label}><div><span><i />{fact.label}</span><strong title={nutrition ? `${formatNutrition(value)}${fact.unit} per serving` : undefined}>{nutrition ? `${formatNutrition(amount)}${fact.unit}` : "—"}</strong></div><div className="np-fact-track"><i style={{ width: `${percent}%` }} /></div></div>; })}<div className="np-other-facts"><strong>Other</strong><div><span>Sodium</span><b>{nutrition ? `${formatNutrition(nutrition.sodium * servings)}mg` : "—"}</b></div></div></aside></div>
  </div>;
}

export function NutriPlanApp() {
  const router = useRouter();
  const pathname = usePathname();
  const routeSlug = pathname.startsWith("/meal/") ? decodeURIComponent(pathname.slice("/meal/".length)) : "";
  const dispatch = useDispatch<AppDispatch>();
  const { foodLog, userProfile, weightCheckIns, hasHydrated } = useSelector((state: RootState) => state.nutrition);
  const [page, setPage] = useState<Page>("meals");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileSetupOpen, setProfileSetupOpen] = useState(false);
  const mealRequestId = useRef(0);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [areas, setAreas] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [activeAreas, setActiveAreas] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [visibleAreaCount, setVisibleAreaCount] = useState(8);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(true);
  const [routeMeal, setRouteMeal] = useState<Meal | null>(null);
  const [routeError, setRouteError] = useState("");
  const [nutrition, setNutrition] = useState<Nutrition | null>(null);
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [servings, setServings] = useState(1);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<{ meal: Meal; nutrition: Nutrition | null }[]>([]);
  const [plannerIngredient, setPlannerIngredient] = useState("");
  const [plannerIngredients, setPlannerIngredients] = useState<string[]>([]);
  const [plannerGoal, setPlannerGoal] = useState("balanced");
  const [plannerMeals, setPlannerMeals] = useState<PlannerResult[]>([]);
  const [plannerLoading, setPlannerLoading] = useState(false);
  useEffect(() => { setPlannerMeals([]); }, [plannerIngredient, plannerIngredients, plannerGoal]);
  const today = useMemo(() => new Date(), []);
  useEffect(() => {
    if (hasHydrated && !userProfile) setProfileSetupOpen(true);
  }, [hasHydrated, userProfile]);
  const todayEntries = useMemo(() => foodLog.filter((entry) => sameDay(entry.loggedAt, today)), [foodLog, today]);
  const todayTotals = useMemo(() => todayEntries.reduce((sum, entry) => ({ calories: sum.calories + entry.calories, protein: sum.protein + entry.protein, carbs: sum.carbs + entry.carbs, fat: sum.fat + entry.fat, fiber: sum.fiber + (entry.fiber || 0), sodium: sum.sodium + (entry.sodium || 0) }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodium: 0 }), [todayEntries]);
  const weekEntries = useMemo(() => foodLog.filter((entry) => Date.now() - new Date(entry.loggedAt).getTime() < 7 * 86400000), [foodLog]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const entries = weekEntries.filter((entry) => sameDay(entry.loggedAt, date));
    return { date, calories: entries.reduce((sum, entry) => sum + entry.calories, 0), count: entries.length, today: sameDay(date.toISOString(), new Date()) };
  }), [weekEntries]);
  const weeklyCalories = weekEntries.reduce((sum, entry) => sum + entry.calories, 0);
  const weeklyProtein = weekEntries.reduce((sum, entry) => sum + entry.protein, 0);
  const weeklyCarbs = weekEntries.reduce((sum, entry) => sum + entry.carbs, 0);
  const weeklyFat = weekEntries.reduce((sum, entry) => sum + entry.fat, 0);
  const weeklyFiber = weekEntries.reduce((sum, entry) => sum + (entry.fiber || 0), 0);
  const dailyTargets = getDailyTargets(userProfile);
  const nav = [
    { key: "meals" as const, label: "Meals & Recipes", icon: "meals" },
    { key: "insights" as const, label: "Insights & Planner", icon: "insights" },
    { key: "foodlog" as const, label: "Food Log", icon: "log" },
  ];

  useEffect(() => {
    let cancelled = false;
    const requestId = ++mealRequestId.current;
    Promise.all([searchMeals(""), getCategories(), getAreasWithMeals()]).then(([recipeList, categoryList, areaList]) => {
      if (cancelled) return;
      setMeals((current) => current.length || requestId !== mealRequestId.current ? current : recipeList);
      setCategories(categoryList);
      setAreas(areaList);
    }).catch((error: Error) => { if (!cancelled && requestId === mealRequestId.current) toast.error(error.message || "Could not load recipes."); }).finally(() => {
      if (!cancelled && requestId === mealRequestId.current) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;
    const requestedPage = new URLSearchParams(window.location.search).get("view");
    if (requestedPage === "meals" || requestedPage === "insights" || requestedPage === "foodlog") setPage(requestedPage);
  }, [pathname]);

  useEffect(() => {
    if (!routeSlug) { setRouteMeal(null); setRouteError(""); return; }
    let cancelled = false;
    setRouteMeal(null); setRouteError(""); setNutrition(null); setNutritionLoading(true); setServings(1);
    void getMealBySlug(routeSlug).then(async (meal) => {
      if (!meal) throw new Error("We could not find this recipe.");
      if (cancelled) return;
      setRouteMeal(meal);
      try {
        const estimate = await analyzeMeal(meal);
        if (!cancelled) setNutrition(estimate);
      } catch (error) {
        if (!cancelled) toast.info((error as Error).message || "Nutrition facts are unavailable for this recipe.");
      }
    }).catch((error: Error) => {
      if (!cancelled) setRouteError(error.message || "We could not load this recipe.");
    }).finally(() => {
      if (!cancelled) setNutritionLoading(false);
    });
    return () => { cancelled = true; };
  }, [routeSlug]);

  useEffect(() => {
    if (!query.trim()) return;
    const requestId = ++mealRequestId.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      searchMeals(query.trim()).then((results) => { if (requestId !== mealRequestId.current) return; setMeals(results); setActiveAreas([]); setActiveCategory(""); }).catch((error: Error) => { if (requestId === mealRequestId.current) toast.error(error.message); }).finally(() => { if (requestId === mealRequestId.current) setLoading(false); });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    if (compareIds.length !== 2) { setComparison([]); return; }
    Promise.all(compareIds.map(async (id) => {
      try {
        const meal = await getMeal(id);
        if (!meal) return { meal: { idMeal: id, strMeal: "Recipe unavailable", strMealThumb: "" }, nutrition: null };
        const estimate = await analyzeMeal(meal);
        return { meal, nutrition: estimate };
      } catch {
        const meal = await getMeal(id).catch(() => null);
        return { meal: meal || { idMeal: id, strMeal: "Recipe unavailable", strMealThumb: "" }, nutrition: null };
      }
    })).then((result) => { if (!cancelled) setComparison(result); });
    return () => { cancelled = true; };
  }, [compareIds]);

  const changePage = (nextPage: Page) => {
    setPage(nextPage);
    setMobileNavOpen(false);
    if (routeSlug) router.push(nextPage === "meals" ? "/" : `/?view=${nextPage}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseArea = async (area: string) => {
    const requestId = ++mealRequestId.current;
    setQuery("");
    const nextAreas = area ? activeAreas.includes(area) ? activeAreas.filter((item) => item !== area) : [...activeAreas, area] : [];
    setActiveAreas(nextAreas); setLoading(true);
    try {
      let categoryMeals: Meal[] | null = null;
      if (activeCategory) categoryMeals = await filterMeals("category", activeCategory);
      if (!nextAreas.length) {
        const results = categoryMeals ? categoryMeals.map((meal) => ({ ...meal, strCategory: activeCategory })) : await searchMeals("");
        if (requestId === mealRequestId.current) { setMeals(results); enrichMealCards(results, requestId); }
        return;
      }
      const groups = await Promise.all(nextAreas.map(async (selectedArea) => ({ selectedArea, meals: await filterMeals("area", selectedArea) })));
      const allowedIds = categoryMeals ? new Set(categoryMeals.map((meal) => meal.idMeal)) : null;
      const uniqueMeals = new Map<string, Meal>();
      for (const group of groups) for (const meal of group.meals) {
        if (allowedIds && !allowedIds.has(meal.idMeal)) continue;
        if (!uniqueMeals.has(meal.idMeal)) uniqueMeals.set(meal.idMeal, { ...meal, strArea: group.selectedArea });
      }
      const results = [...uniqueMeals.values()].map((meal) => activeCategory ? { ...meal, strCategory: activeCategory } : meal);
      if (requestId === mealRequestId.current) { setMeals(results); enrichMealCards(results, requestId); }
    } catch (error) { if (requestId === mealRequestId.current) toast.error((error as Error).message); }
    finally { if (requestId === mealRequestId.current) setLoading(false); }
  };

  const chooseCategory = async (category: string) => {
    const requestId = ++mealRequestId.current;
    setActiveCategory(category); setActiveAreas([]); setQuery(""); setLoading(true);
    try {
      const categoryMeals = category ? await filterMeals("category", category) : null;
      const results = categoryMeals ? categoryMeals.map((meal) => ({ ...meal, strCategory: category })) : await searchMeals("");
      if (requestId === mealRequestId.current) { setMeals(results); enrichMealCards(results, requestId); }
    }
    catch (error) { if (requestId === mealRequestId.current) toast.error((error as Error).message); }
    finally { if (requestId === mealRequestId.current) setLoading(false); }
  };

  const enrichMealCards = (candidates: Meal[], requestId = mealRequestId.current) => {
    const needsDetails = candidates.filter((meal) => !meal.strInstructions).slice(0, 32);
    if (!needsDetails.length) return;
    void (async () => {
      for (let index = 0; index < needsDetails.length; index += 6) {
        const batch = needsDetails.slice(index, index + 6);
        const details = await Promise.all(batch.map(async (meal) => {
          try { return await getMeal(meal.idMeal); } catch { return null; }
        }));
        const detailsById = new Map(details.filter((meal): meal is Meal => Boolean(meal)).map((meal) => [meal.idMeal, meal]));
        if (requestId !== mealRequestId.current) return;
        setMeals((current) => current.map((meal) => {
          const details = detailsById.get(meal.idMeal);
          return details ? { ...details, ...meal } : meal;
        }));
      }
    })();
  };

  const openMeal = (meal: Meal) => router.push(`/meal/${slugifyMeal(meal.strMeal)}`);

  const logMeal = () => {
    const mealToLog = routeMeal;
    if (!mealToLog || !nutrition) { toast.info("Wait for the nutrition estimate before logging this meal."); return; }
    dispatch(addFoodEntry({
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      loggedAt: new Date().toISOString(),
      name: mealToLog.strMeal,
      image: mealToLog.strMealThumb,
      servings,
      calories: nutrition.caloriesPerServing * servings,
      protein: nutrition.protein * servings,
      carbs: nutrition.carbs * servings,
      fat: nutrition.fat * servings,
      fiber: nutrition.fiber * servings,
      sugar: nutrition.sugar * servings,
      sodium: nutrition.sodium * servings,
    }));
    toast.success(`${mealToLog.strMeal} added to your food log.`);
    setPage("foodlog");
    if (routeSlug) router.push("/?view=foodlog");
  };

  const toggleCompare = (meal: Meal) => {
    if (compareIds.length >= 2) {
      toast.info("Two meals are already selected. Clear selection to start a new comparison.");
      return;
    }
    if (compareIds.includes(meal.idMeal)) {
      setCompareIds((current) => current.filter((id) => id !== meal.idMeal));
      return;
    }
    setCompareIds((current) => current.length < 2 ? [...current, meal.idMeal] : current);
    toast.info(compareIds.length === 1 ? "Meal added. Comparing your pair…" : "Choose one more meal to compare.");
  };

  const planMeals = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plannerIngredients.length) { toast.info("Choose at least one ingredient from the suggestions."); return; }
    setPlannerLoading(true);
    setPlannerMeals([]);
    try {
      const ingredientResults = await Promise.all(plannerIngredients.map(async (ingredient) => ({ ingredient, meals: await filterMeals("ingredient", ingredient) })));
      const mealIds = ingredientResults[0]?.meals.map((meal) => meal.idMeal) || [];
      const sharedIds = mealIds.filter((id) => ingredientResults.every(({ meals }) => meals.some((meal) => meal.idMeal === id)));
      const detailed = await Promise.all(sharedIds.slice(0, 12).map((id) => getMeal(id)));
      const score = (meal: Meal) => {
        const ingredients = Array.from({ length: 20 }, (_, index) => meal[`strIngredient${index + 1}`] || "").join(" ");
        const text = `${meal.strCategory || ""} ${meal.strMeal} ${ingredients}`.toLowerCase();
        if (plannerGoal === "vegetarian") return /vegetarian|vegan|plant|beans|lentil|chickpea|tofu/.test(text) ? 3 : /chicken|beef|pork|fish|lamb/.test(text) ? -3 : 0;
        if (plannerGoal === "protein" || plannerGoal === "muscle") return /chicken|beef|fish|egg|bean|lentil|tofu|chickpea|yogurt/.test(text) ? 2 : 0;
        if (plannerGoal === "lighter") return /salad|vegetable|soup|grilled|fish/.test(text) ? 2 : 0;
        return 0;
      };
      const sorted = detailed.filter((meal): meal is Meal => Boolean(meal)).sort((a, b) => score(b) - score(a) || a.strMeal.localeCompare(b.strMeal));
      const assessGoal = (meal: Meal): Pick<PlannerResult, "goalFit" | "fitType"> => {
        const ingredients = Array.from({ length: 20 }, (_, index) => meal[`strIngredient${index + 1}`] || "").join(" ").toLowerCase();
        const text = `${meal.strMeal} ${meal.strCategory || ""} ${ingredients}`.toLowerCase();
        if (plannerGoal === "protein") return /chicken|beef|fish|egg|bean|lentil|tofu|chickpea|yogurt|prawn|shrimp/.test(text)
          ? { goalFit: "Matches your protein-rich goal · has a protein source", fitType: "match" }
          : { goalFit: "May need a protein-rich side or ingredient", fitType: "consider" };
        if (plannerGoal === "muscle") return /chicken|beef|fish|egg|bean|lentil|tofu|chickpea|yogurt|prawn|shrimp/.test(text)
          ? { goalFit: "Supports your muscle-building goal · protein source included", fitType: "match" }
          : { goalFit: "Consider adding a protein-rich food to support your goal", fitType: "consider" };
        if (plannerGoal === "vegetarian") return /chicken|beef|pork|lamb|fish|salmon|tuna|prawn|shrimp|bacon|ham/.test(ingredients)
          ? { goalFit: "May not fit a plant-forward preference", fitType: "consider" }
          : { goalFit: "Looks plant-forward from listed ingredients", fitType: "match" };
        if (plannerGoal === "lighter") return /salad|vegetable|soup|grilled|fish/.test(text)
          ? { goalFit: "Looks like a lighter-style recipe", fitType: "match" }
          : { goalFit: "Portion size and preparation may change how light it is", fitType: "consider" };
        return { goalFit: "Balanced goal · check portions and nutrition facts", fitType: "neutral" };
      };
      setPlannerMeals(sorted.slice(0, 4).map((meal) => ({ meal, matchedIngredients: plannerIngredients, ...assessGoal(meal) })));
      if (!sorted.length) toast.info("No meals matched every ingredient. Remove one ingredient or try another combination.");
    } catch (error) { toast.error((error as Error).message); }
    finally { setPlannerLoading(false); }
  };

  const daysOnGoal = weekDays.filter((day) => day.count > 0 && day.calories >= dailyTargets.calories * 0.9 && day.calories <= dailyTargets.calories * 1.1).length;

  return (
    <div className="np-shell">
      {mobileNavOpen && <button className="np-sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`np-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="np-brand"><div className="np-brand-mark"><Icon name="leaf" size={23} /></div><div><strong>NutriPlan</strong><span>Your Wellness Journey</span></div><button className="np-close-nav" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><Icon name="close" /></button></div>
        <div className="np-nav-label">MAIN MENU</div>
        <nav className="np-nav">{nav.map((item) => <button key={item.key} className={`np-nav-item ${page === item.key ? "active" : ""}`} onClick={() => changePage(item.key)}><Icon name={item.icon} /><span>{item.label}</span></button>)}</nav>
      </aside>

      <main className="np-main">
        <header className="np-header">
          <button className="np-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">☰</button>
          <div className="np-header-copy">
            <h1>{routeSlug ? "Recipe Details" : page === "meals" ? "Meals & Recipes" : page === "insights" ? "Insights & Planner" : "Food Log"}</h1>
            <p>{routeSlug ? "View full recipe information and nutrition facts" : page === "meals" ? "Discover delicious recipes made for real life" : page === "insights" ? "A clearer picture of your everyday nutrition" : "Track your daily nutrition and food intake"}</p>
          </div>
          {!routeSlug && <div className="np-header-date"><span className="np-live-dot" />{today.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div>}
        </header>

        {routeSlug ? routeMeal ? <RecipeDetailPage key={routeSlug} meal={routeMeal} nutrition={nutrition} loading={nutritionLoading} servings={servings} setServings={setServings} logMeal={logMeal} back={() => router.push("/")} /> : <div className="np-page np-recipe-loading">{!routeError && <span className="np-loading-ring" aria-hidden="true" />}<strong>{routeError || "Loading recipe details…"}</strong>{routeError && <button className="np-outline-button" onClick={() => router.push("/")}>Back to recipes</button>}</div> : <>
          {page === "meals" && <MealsPage meals={meals} categories={categories} areas={areas} loading={loading} query={query} setQuery={setQuery} activeAreas={activeAreas} chooseArea={chooseArea} activeCategory={activeCategory} chooseCategory={chooseCategory} visibleAreaCount={visibleAreaCount} setVisibleAreaCount={setVisibleAreaCount} showAllCategories={showAllCategories} setShowAllCategories={setShowAllCategories} view={view} setView={setView} compareIds={compareIds} toggleCompare={toggleCompare} comparison={comparison} clearComparison={() => setCompareIds([])} openMeal={openMeal} />}
          {page === "foodlog" && <FoodLogPage entries={foodLog} todayEntries={todayEntries} totals={todayTotals} targets={dailyTargets} weekDays={weekDays} weekCalories={weeklyCalories} weekEntryCount={weekEntries.length} daysOnGoal={daysOnGoal} removeEntry={(id) => { dispatch(removeFoodEntry(id)); toast.success("Meal removed from your log."); }} clearLog={() => { if (!foodLog.length) return; if (window.confirm("Clear all logged meals? This cannot be undone.")) { dispatch(clearFoodLog()); toast.success("Your food log has been cleared."); } }} goMeals={() => changePage("meals")} />}
          {page === "insights" && <InsightsPage totals={todayTotals} todayCount={todayEntries.length} weekDays={weekDays} weekCalories={weeklyCalories} weekEntries={weekEntries} weeklyProtein={weeklyProtein} weeklyCarbs={weeklyCarbs} weeklyFat={weeklyFat} weeklyFiber={weeklyFiber} daysOnGoal={daysOnGoal} plannerIngredient={plannerIngredient} setPlannerIngredient={setPlannerIngredient} plannerIngredients={plannerIngredients} setPlannerIngredients={setPlannerIngredients} plannerGoal={plannerGoal} setPlannerGoal={setPlannerGoal} plannerMeals={plannerMeals} plannerLoading={plannerLoading} planMeals={planMeals} openMeal={openMeal} userProfile={userProfile} targets={dailyTargets} weightCheckIns={weightCheckIns} recordWeight={(weightKg) => { const now = new Date(); const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; dispatch(addWeightCheckIn({ date, weightKg })); toast.success("Weight check-in saved."); }} saveProfile={(profile) => { dispatch(setUserProfile(profile)); toast.success("Your nutrition profile has been saved."); }} />}
        </>}
      </main>
      {profileSetupOpen && hasHydrated && !userProfile && <ProfileSetupDialog onDismiss={() => setProfileSetupOpen(false)} onSave={(profile) => { dispatch(setUserProfile(profile)); setProfileSetupOpen(false); toast.success("Your nutrition profile has been saved."); }} />}
    </div>
  );
}

function MealsPage(props: {
  meals: Meal[]; categories: Category[]; areas: string[]; loading: boolean; query: string; setQuery: (value: string) => void;
  activeAreas: string[]; chooseArea: (area: string) => void; activeCategory: string; chooseCategory: (category: string) => void;
  visibleAreaCount: number; setVisibleAreaCount: (value: number | ((current: number) => number)) => void; showAllCategories: boolean; setShowAllCategories: (value: boolean) => void; view: "grid" | "list"; setView: (value: "grid" | "list") => void;
  compareIds: string[]; toggleCompare: (meal: Meal) => void;
  comparison: { meal: Meal; nutrition: Nutrition | null }[]; clearComparison: () => void; openMeal: (meal: Meal) => void;
}) {
  const categoryThemes: Record<string, string> = { Beef: "cat-red", Goat: "cat-red", Pork: "cat-red", Chicken: "cat-orange", Lamb: "cat-amber", Dessert: "cat-pink", Breakfast: "cat-amber", Pasta: "cat-amber", Miscellaneous: "cat-gray", Seafood: "cat-blue", Starter: "cat-cyan", Side: "cat-teal", Vegan: "cat-green", Vegetarian: "cat-lime" };
  const categoryIcons: Record<string, string> = { Beef: "meat", Chicken: "meat", Dessert: "dessert", Lamb: "meat", Miscellaneous: "fork", Pasta: "pasta", Pork: "meat", Seafood: "fish", Side: "carrot", Starter: "fork", Vegan: "leaf", Vegetarian: "sprout", Breakfast: "dessert", Goat: "meat" };
  const visibleAreas = props.areas.slice(0, props.visibleAreaCount);
  return (
    <div className="np-page np-meals-page">
      <section className="np-meal-search-panel">
        <label className="np-search-box"><Icon name="search" size={20} /><input value={props.query} onChange={(event) => props.setQuery(event.target.value)} placeholder="Search recipes, ingredients or cuisines" /></label>
        <div className={`np-cuisine-grid ${props.visibleAreaCount > 8 ? "is-expanded" : ""}`}><button className={`np-cuisine-pill ${props.activeAreas.length === 0 ? "active" : ""}`} onClick={() => props.chooseArea("")}>All Cuisines</button>{visibleAreas.map((area) => <button key={area} className={`np-cuisine-pill ${props.activeAreas.includes(area) ? "active" : ""}`} aria-pressed={props.activeAreas.includes(area)} onClick={() => props.chooseArea(area)}>{area}</button>)}</div>
        {(props.areas.length > 8 || props.visibleAreaCount > 8) && <div className="np-cuisine-controls">{props.visibleAreaCount < props.areas.length && <button className="np-show-more" aria-expanded={props.visibleAreaCount > 8} onClick={() => props.setVisibleAreaCount((current) => Math.min(current + 12, props.areas.length))}>Show more<Icon name="chevron" size={15} /></button>}{props.visibleAreaCount > 8 && <button className="np-show-less" onClick={() => { const nextCount = Math.max(8, props.visibleAreaCount - 12); if (props.activeAreas.some((area) => !props.areas.slice(0, nextCount).includes(area))) props.chooseArea(""); props.setVisibleAreaCount(nextCount); }}>Show less<Icon name="chevron" size={15} /></button>}</div>}
      </section>

      <section className="np-section np-category-section">
        <div className="np-section-heading"><div><h2>Browse by Meal Type</h2><p>Find the perfect recipe for any time of day</p></div><button className="np-category-count np-category-toggle" onClick={() => props.setShowAllCategories(!props.showAllCategories)}>{props.showAllCategories ? "Show less" : "View All"} <Icon name="arrow" size={13} /></button></div>
        <div className="np-category-grid"><button className={`category-card np-category-card cat-emerald ${!props.activeCategory ? "selected" : ""}`} aria-pressed={!props.activeCategory} onClick={() => props.chooseCategory("")}><span className="category-icon np-category-art"><Icon name="grid" size={19} /></span><span><strong>All Meal Types</strong></span></button>{(props.showAllCategories ? props.categories : props.categories.slice(0, 11)).map((category) => <button key={category.strCategory} onClick={() => props.chooseCategory(props.activeCategory === category.strCategory ? "" : category.strCategory)} className={`category-card np-category-card ${categoryThemes[category.strCategory] || "cat-emerald"} ${props.activeCategory === category.strCategory ? "selected" : ""}`}><span className="category-icon np-category-art"><Icon name={categoryIcons[category.strCategory] || "fork"} size={19} /></span><span><strong>{category.strCategory}</strong></span></button>)}</div>
      </section>

      <section className="np-section np-recipes-section">
        <div className="np-section-heading np-recipes-heading"><div><h2>{props.activeCategory ? `${props.activeCategory} Recipes` : props.activeAreas.length ? `${props.activeAreas.join(" + ")} Recipes` : "All Recipes"}</h2><p>{props.loading ? "Finding recipes…" : `Showing ${props.meals.length} recipes`}</p></div><div className="np-view-switch"><button className={props.view === "grid" ? "active" : ""} onClick={() => props.setView("grid")} aria-label="Grid view">▦</button><button className={props.view === "list" ? "active" : ""} onClick={() => props.setView("list")} aria-label="List view">☷</button></div></div>
        {props.compareIds.length > 0 && <section className="np-compare-panel"><div className="np-compare-copy"><span className="np-compare-icon"><Icon name="insights" /></span><div><strong>Compare two meals</strong><p>Choose up to two recipes to see estimated nutrition per serving.</p></div></div><button className="np-text-button" onClick={props.clearComparison}>Clear selection</button>
          {props.compareIds.length > 0 && <p className="np-compare-progress">{props.compareIds.length} of 2 meals selected</p>}
          {props.compareIds.length === 2 && !props.comparison.length && <div className="np-planner-loading"><span className="np-spinner" />Loading both nutrition estimates…</div>}
          {props.comparison.length > 0 && <div className="np-meal-comparison">{props.comparison.map(({ meal, nutrition }) => <div className="np-comparison-card" key={meal.idMeal}><img src={meal.strMealThumb} alt="" /><div className="np-comparison-title"><strong>{meal.strMeal}</strong><small>{"Per serving"}</small></div>{nutrition ? <div className="np-comparison-nutrients"><span><b>{formatNumber(nutrition.caloriesPerServing)}</b> kcal</span><span><b>{formatNumber(nutrition.protein)}g</b> protein</span><span><b>{formatNumber(nutrition.carbs)}g</b> carbs</span><span><b>{formatNumber(nutrition.fat)}g</b> fat</span></div> : <span className="np-muted">Nutrition estimate unavailable</span>}</div>)}</div>}
        </section>}
        {props.loading ? <div className={`np-meal-grid ${props.view === "list" ? "is-list" : ""}`}>{Array.from({ length: 8 }, (_, index) => <div className="np-recipe-skeleton" key={index} />)}</div> : props.meals.length ? <div className={`np-meal-grid ${props.view === "list" ? "is-list" : ""}`}>{props.meals.slice(0, 32).map((meal) => <RecipeCard key={meal.idMeal} meal={meal} selected={props.compareIds.includes(meal.idMeal)} toggleCompare={() => props.toggleCompare(meal)} open={() => props.openMeal(meal)} />)}</div> : <EmptyState title="No recipes found" text="Try a different search or browse another cuisine." />}
      </section>
    </div>
  );
}

function RecipeCard({ meal, selected, toggleCompare, open }: { meal: Meal; selected: boolean; toggleCompare: () => void; open: () => void }) {
  const category = meal.strCategory || "Recipe";
  const area = meal.strArea || "All cuisines";
  const instructions = meal.strInstructions?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || "";
  const ingredients = Array.from({ length: 20 }, (_, index) => meal[`strIngredient${index + 1}`]?.trim()).filter((ingredient): ingredient is string => Boolean(ingredient));
  const summary = instructions || (ingredients.length ? `Made with ${ingredients.slice(0, 3).join(", ")}. Open the recipe for the full method.` : `A ${area} ${category.toLowerCase()} recipe. Open to explore ingredients and preparation.`);
  const shortSummary = summary.length > 105 ? `${summary.slice(0, 102).replace(/\s+\S*$/, "")}…` : summary;
  return <article className="np-recipe-card">
    <button className="np-recipe-image" onClick={open} aria-label={`Open ${meal.strMeal}`}><img src={meal.strMealThumb} alt={meal.strMeal} loading="lazy" /><span className="np-recipe-tags"><span className="np-recipe-category">{category}</span><span className="np-recipe-area">{area}</span></span></button>
    <div className="np-recipe-info"><button className="np-recipe-title" onClick={open}>{meal.strMeal}</button><p className="np-recipe-description">{shortSummary}</p><div className="np-recipe-footer"><span><Icon name="fork" size={14} />{category}</span><span><Icon name="globe" size={14} />{area}</span></div><div className="np-recipe-actions"><button className={`np-compare-button ${selected ? "selected" : ""}`} onClick={toggleCompare}><Icon name={selected ? "check" : "insights"} size={15} />{selected ? "Selected" : "Compare"}</button><button className="np-open-recipe" onClick={open}>View recipe <Icon name="arrow" size={15} /></button></div></div>
  </article>;
}

function ProfileSetupDialog({ onSave, onDismiss }: { onSave: (profile: UserNutritionProfile) => void; onDismiss: () => void }) {
  const [profile, setProfile] = useState<UserNutritionProfile>({ age: 30, sex: "", heightCm: 170, weightKg: 70, activity: "moderate", goal: "maintain", resistanceTrainingDaysPerWeek: 0, trainingExperience: "new" });
  const update = <K extends keyof UserNutritionProfile>(key: K, value: UserNutritionProfile[K]) => setProfile((current) => ({ ...current, [key]: value }));
  return <div className="np-profile-modal-backdrop"><section className="np-profile-modal" role="dialog" aria-modal="true" aria-labelledby="np-profile-modal-title"><div className="np-profile-modal-heading"><span className="np-profile-modal-icon"><Icon name="target" size={22} /></span><span className="np-eyebrow">A PERSONAL STARTING POINT</span><h2 id="np-profile-modal-title">Set your nutrition goals</h2><p>Tell us a little about yourself to estimate your daily calorie and nutrient targets. You can change these any time in Insights & Planner.</p></div><form className="np-profile-form" onSubmit={(event) => { event.preventDefault(); onSave(profile); }}>
    <label>Age (13–90)<input type="number" min="13" max="90" required value={profile.age} onChange={(event) => update("age", Number(event.target.value))} /></label>
    <label>Sex used for estimate<select required value={profile.sex === "unspecified" ? "" : profile.sex} onChange={(event) => update("sex", event.target.value as UserNutritionProfile["sex"])}><option value="" disabled>Select sex</option><option value="female">Female</option><option value="male">Male</option></select></label>
    <label>Height (cm)<input type="number" min="120" max="230" required value={profile.heightCm} onChange={(event) => update("heightCm", Number(event.target.value))} /></label>
    <label>Weight (30–250 kg)<input type="number" min="30" max="250" step="0.1" required value={profile.weightKg} onChange={(event) => update("weightKg", Number(event.target.value))} /></label>
    <label>Activity level<select value={profile.activity} onChange={(event) => update("activity", event.target.value as UserNutritionProfile["activity"])}><option value="sedentary">Mostly sitting</option><option value="light">Light activity</option><option value="moderate">Moderate activity</option><option value="high">High activity</option></select></label>
    <label>Primary goal<select value={profile.goal === "gain" ? "gain_weight" : profile.goal} onChange={(event) => update("goal", event.target.value as UserNutritionProfile["goal"])}><option value="maintain">Maintain weight</option><option value="lose">Reduce body fat gradually</option><option value="gain_muscle">Build muscle</option><option value="gain_weight">Gain weight gradually</option><option value="performance">Support active training</option></select></label>
    {profile.goal === "gain_muscle" && <><label>Resistance training days per week<input type="number" min="0" max="7" value={profile.resistanceTrainingDaysPerWeek ?? 0} onChange={(event) => update("resistanceTrainingDaysPerWeek", Number(event.target.value))} /></label><label>Training experience<select value={profile.trainingExperience || "new"} onChange={(event) => update("trainingExperience", event.target.value as UserNutritionProfile["trainingExperience"])}><option value="new">New or returning</option><option value="consistent">Consistent training</option><option value="experienced">Experienced</option></select></label></>}
    <div className="np-profile-modal-actions"><button className="np-outline-button" type="button" onClick={onDismiss}>Set up later</button><button className="np-primary-button" type="submit">Save goals</button></div>
  </form><small className="np-profile-modal-note">Estimates are for general wellness planning and do not replace medical advice.</small></section></div>;
}

function InsightsPage(props: {
  totals: { calories: number; protein: number; carbs: number; fat: number; fiber: number; sodium: number }; todayCount: number;
  weekDays: { date: Date; calories: number; count: number; today: boolean }[]; weekCalories: number; weekEntries: FoodEntry[];
  weeklyProtein: number; weeklyCarbs: number; weeklyFat: number; weeklyFiber: number; daysOnGoal: number;
  plannerIngredient: string; setPlannerIngredient: (value: string) => void; plannerIngredients: string[]; setPlannerIngredients: (value: string[] | ((current: string[]) => string[])) => void; plannerGoal: string; setPlannerGoal: (value: string) => void;
  plannerMeals: PlannerResult[]; plannerLoading: boolean; planMeals: (event: FormEvent<HTMLFormElement>) => void; openMeal: (meal: Meal) => void;
  userProfile: UserNutritionProfile | null; targets: DailyTargets; weightCheckIns: WeightCheckIn[]; recordWeight: (weightKg: number) => void; saveProfile: (profile: UserNutritionProfile) => void;
}) {
  const [profileForm, setProfileForm] = useState<UserNutritionProfile>(props.userProfile || { age: 30, sex: "", heightCm: 170, weightKg: 70, activity: "moderate", goal: "maintain", resistanceTrainingDaysPerWeek: 0, trainingExperience: "new" });
  const [weightInput, setWeightInput] = useState(String(props.userProfile?.weightKg || ""));
  const [ingredientOptions, setIngredientOptions] = useState<string[]>([]);
  const [ingredientListLoading, setIngredientListLoading] = useState(true);
  const [ingredientMenuOpen, setIngredientMenuOpen] = useState(false);
  useEffect(() => {
    let active = true;
    getIngredients().then((ingredients) => { if (active) setIngredientOptions(ingredients); }).catch(() => { if (active) toast.info("Ingredient suggestions are temporarily unavailable."); }).finally(() => { if (active) setIngredientListLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (props.userProfile) setProfileForm(props.userProfile); }, [props.userProfile]);
  useEffect(() => { if (props.userProfile) setWeightInput(String(props.userProfile.weightKg)); }, [props.userProfile?.weightKg]);
  const ingredientSuggestions = props.plannerIngredient.trim()
    ? ingredientOptions.filter((ingredient) => ingredient.toLocaleLowerCase().includes(props.plannerIngredient.trim().toLocaleLowerCase()) && !props.plannerIngredients.some((selected) => selected.toLocaleLowerCase() === ingredient.toLocaleLowerCase())).slice(0, 8)
    : [];
  const addPlannerIngredient = (ingredient: string) => {
    const canonical = ingredientOptions.find((option) => option.toLocaleLowerCase() === ingredient.trim().toLocaleLowerCase());
    if (!canonical || props.plannerIngredients.some((selected) => selected.toLocaleLowerCase() === canonical.toLocaleLowerCase())) return;
    props.setPlannerIngredients((current) => [...current, canonical]);
    props.setPlannerIngredient("");
    setIngredientMenuOpen(false);
  };
  const updateProfile = <K extends keyof UserNutritionProfile>(key: K, value: UserNutritionProfile[K]) => setProfileForm((current) => ({ ...current, [key]: value }));
  const dailyGoal = props.targets.calories;
  const caloriesProgress = Math.min(100, Math.round((props.totals.calories / dailyGoal) * 100));
  const maxCalories = Math.max(2000, ...props.weekDays.map((day) => day.calories));
  const recentProtein = props.weekEntries.length ? Math.round(props.weeklyProtein / props.weekEntries.length) : 0;
  const activeDays = props.weekDays.filter((day) => day.count > 0).length;
  const cadence = activeDays ? (props.weekEntries.length / activeDays).toFixed(1) : "0";
  const maxDay = props.weekDays.reduce((best, day) => day.calories > best.calories ? day : best, props.weekDays[0]);
  const chartEntries = props.weightCheckIns.slice(-8);
  const chartMin = chartEntries.length ? Math.min(...chartEntries.map((entry) => entry.weightKg)) - 1 : 0;
  const chartMax = chartEntries.length ? Math.max(...chartEntries.map((entry) => entry.weightKg)) + 1 : 1;
  const chartPoints = chartEntries.map((entry, index) => `${chartEntries.length === 1 ? 300 : 30 + index * (540 / (chartEntries.length - 1))},${145 - ((entry.weightKg - chartMin) / (chartMax - chartMin || 1)) * 110}`).join(" ");
  return (
    <div className="np-page np-insights-page">
      <section className="np-insights-hero">
        <div className="np-hero-glow np-glow-one" /><div className="np-hero-glow np-glow-two" />
        <div className="np-hero-main"><h2>Feel good about<br /><em>the little things.</em></h2><p>Nutrition is a journey, not a finish line. Here’s how your choices are adding up this week.</p><div className="np-hero-chips"><span><Icon name="flame" size={15} /> {formatNumber(props.totals.calories)} kcal today</span><span><Icon name="fork" size={15} /> {props.todayCount} {props.todayCount === 1 ? "meal" : "meals"} logged</span></div></div>
        <div className="np-hero-visual"><div className="np-orbit orbit-a" /><div className="np-orbit orbit-b" /><div className="np-hero-bowl"><span>🥑</span></div><div className="np-hero-callout"><span className="np-callout-dot" /> A little better, every day</div><div className="np-hero-leaf leaf-a">✦</div><div className="np-hero-leaf leaf-b">✧</div></div>
      </section>

      <section className="np-personal-goals">
        <div className="np-personal-goals-heading"><div><span className="np-eyebrow">PERSONAL NUTRITION ESTIMATE</span><h2>Set your daily targets</h2><p>Share a few details to estimate your BMI and daily nutrition goals.</p></div>{props.userProfile && <span className="np-profile-saved">Profile saved</span>}</div>
        <div className="np-profile-layout">
          <form className="np-profile-form" onSubmit={(event) => { event.preventDefault(); props.saveProfile(profileForm); }}>
            <label>Age (13–90) <input type="number" min="13" max="90" required value={profileForm.age} onChange={(event) => updateProfile("age", Number(event.target.value))} /></label>
            <label>Sex used for estimate <select required value={profileForm.sex === "unspecified" ? "" : profileForm.sex} onChange={(event) => updateProfile("sex", event.target.value as UserNutritionProfile["sex"])}><option value="" disabled>Select sex</option><option value="female">Female</option><option value="male">Male</option></select></label>
            <label>Height (cm) <input type="number" min="120" max="230" required value={profileForm.heightCm} onChange={(event) => updateProfile("heightCm", Number(event.target.value))} /></label>
            <label>Weight (30–250 kg) <input type="number" min="30" max="250" step="0.1" required value={profileForm.weightKg} onChange={(event) => updateProfile("weightKg", Number(event.target.value))} /></label>
            <label>Activity level <select value={profileForm.activity} onChange={(event) => updateProfile("activity", event.target.value as UserNutritionProfile["activity"])}><option value="sedentary">Mostly sitting</option><option value="light">Light activity</option><option value="moderate">Moderate activity</option><option value="high">High activity</option></select></label>
            <label>Primary goal <select value={profileForm.goal === "gain" ? "gain_weight" : profileForm.goal} onChange={(event) => updateProfile("goal", event.target.value as UserNutritionProfile["goal"])}><option value="maintain">Maintain weight</option><option value="lose">Reduce body fat gradually</option><option value="gain_muscle">Build muscle</option><option value="gain_weight">Gain weight gradually</option><option value="performance">Support active training</option></select></label>
            {profileForm.goal === "gain_muscle" && <><label>Resistance training days per week <input type="number" min="0" max="7" value={profileForm.resistanceTrainingDaysPerWeek ?? 0} onChange={(event) => updateProfile("resistanceTrainingDaysPerWeek", Number(event.target.value))} /></label><label>Training experience <select value={profileForm.trainingExperience || "new"} onChange={(event) => updateProfile("trainingExperience", event.target.value as UserNutritionProfile["trainingExperience"])}><option value="new">New or returning</option><option value="consistent">Consistent training</option><option value="experienced">Experienced</option></select></label></>}
            <button className="np-primary-button" type="submit">Calculate my targets</button>
          </form>
          <div className="np-target-results">
            {props.userProfile ? <>
              <div className="np-bmi-result"><span>Estimated BMI</span><strong>{props.targets.bmi?.toFixed(1)}</strong><small>{props.targets.bmi ? getBmiCategory(props.targets.bmi, props.userProfile.age) : ""} · screening estimate only</small></div>
              {props.userProfile && props.targets.bmi !== null && <div className="np-goal-guidance"><strong>{getGoalLabel(props.userProfile.goal)}</strong><p>{getGoalDescription(props.userProfile, props.targets.bmi)}</p></div>}
              <div className="np-target-grid"><div><span>Calories</span><strong>{formatNumber(props.targets.calories)} kcal</strong></div><div><span>Protein target</span><strong>{formatNumber(props.targets.protein)} g</strong>{props.userProfile.goal === "gain_muscle" && props.userProfile.age >= 20 && <small className="np-target-range">Evidence-based range: {formatNumber(props.targets.proteinMin)}–{formatNumber(props.targets.proteinMax)} g/day</small>}</div><div><span>Carbs</span><strong>{formatNumber(props.targets.carbs)} g</strong></div><div><span>Fat</span><strong>{formatNumber(props.targets.fat)} g</strong></div><div><span>Fiber</span><strong>{formatNumber(props.targets.fiber)} g</strong></div><div><span>Sodium range</span><strong>{formatNumber(props.targets.sodiumMin)}–{formatNumber(props.targets.sodiumMax)} mg</strong></div></div>
            </> : <div className="np-target-empty"><Icon name="target" size={24} /><strong>Your estimates will appear here</strong><p>Enter your details and calculate to personalize the daily goals used in your Food Log.</p><span>General sodium reference: 1,500–2,300 mg/day</span></div>}
          </div>
        </div>
        <p className="np-target-disclaimer">Estimates are general wellness guidance, not medical advice. Ages 13–18 use adolescent energy equations; no intentional calorie deficit or surplus is applied under 20. BMI is a screening measure and cannot distinguish muscle from fat. Pediatric BMI categories require an age- and sex-specific percentile. Individual needs vary, this estimate does not account for pregnancy, medical conditions, or medications, and the adult calorie equation is less validated above age 78.</p>
        <div className="np-input-effects"><h3>How your details shape the estimate</h3><ul><li><strong>Age, sex, height, and weight</strong> estimate energy needs and BMI; ages 13–18 use growth-aware energy references.</li><li><strong>Activity level</strong> adjusts estimated daily energy needs.</li><li><strong>Your goal</strong> changes adult calorie balance; adult muscle and training goals also raise the protein estimate.</li><li><strong>BMI</strong> provides screening context, not a diagnosis or automatic goal. Under 20, use an age- and sex-specific percentile; for adults, a BMI below 18.5 prevents a fat-loss deficit.</li></ul></div>
        <div className="np-estimate-sources"><span>Calculation references:</span><a href="https://www.nal.usda.gov/human-nutrition-and-food-safety/dri-calculator" target="_blank" rel="noreferrer">USDA DRI Calculator</a><a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Mifflin–St Jeor equation</a><a href="https://www.canada.ca/en/health-canada/services/food-nutrition/food-nutrition-surveillance/health-nutrition-surveys/canadian-community-health-survey-cchs/reference-guide-understanding-using-data-2015.html" target="_blank" rel="noreferrer">Adolescent energy equations</a><a href="https://www.cdc.gov/bmi/child-teen-calculator/" target="_blank" rel="noreferrer">CDC child and teen BMI guidance</a><a href="https://www.cdc.gov/bmi/about/index.html" target="_blank" rel="noreferrer">CDC adult BMI guidance</a><a href="https://nap.nationalacademies.org/resource/25353/030519DRISodiumPotassium.pdf" target="_blank" rel="noreferrer">National Academies sodium DRIs</a><a href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/" target="_blank" rel="noreferrer">NIH exercise protein guidance</a></div>
        {props.userProfile?.goal === "gain_muscle" && <div className="np-muscle-plan"><div><span className="np-eyebrow">EVIDENCE-LED STARTING POINT</span><h3>Muscle-building nutrition plan</h3><p>Protein target: <strong>{formatNumber(props.targets.protein)} g/day</strong> <span>({formatNumber(props.targets.proteinMin)}–{formatNumber(props.targets.proteinMax)} g range)</span>. Pair nutrition with progressive resistance training; food targets alone cannot create muscle gain.</p></div><div className="np-plan-guidance"><strong>What shapes this estimate</strong><span>{formatNumber(props.userProfile.weightKg)} kg body weight · {props.userProfile.resistanceTrainingDaysPerWeek ?? 0} lifting days/week · {props.userProfile.trainingExperience || "new"} training experience</span><small>Evidence references: <a href="https://pubmed.ncbi.nlm.nih.gov/28642676/" target="_blank" rel="noreferrer">ISSN protein position stand</a> and <a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noreferrer">ACSM resistance-training review</a>. This is an estimate, not a certified individual program.</small></div></div>}
      </section>

      <section className="np-weight-progress"><div className="np-weight-progress-heading"><div><span className="np-eyebrow">BODY-WEIGHT CHECK-INS</span><h2>Follow your trend</h2><p>Weight over time is one progress signal; it does not measure muscle mass.</p></div><form onSubmit={(event) => { event.preventDefault(); const value = Number(weightInput); if (value >= 30 && value <= 250) props.recordWeight(value); }}><label htmlFor="weight-checkin">Today&apos;s weight</label><div><input id="weight-checkin" type="number" min="30" max="250" step="0.1" required value={weightInput} onChange={(event) => setWeightInput(event.target.value)} placeholder="kg" /><button className="np-primary-button" type="submit">Save check-in</button></div></form></div>{chartEntries.length > 1 ? <div className="np-weight-chart"><div className="np-weight-chart-scale"><span>{formatNumber(chartMax)} kg</span><span>{formatNumber(chartMin)} kg</span></div><svg viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label="Body weight check-in trend"><line x1="30" y1="35" x2="570" y2="35" /><line x1="30" y1="90" x2="570" y2="90" /><line x1="30" y1="145" x2="570" y2="145" /><polyline points={chartPoints} />{chartEntries.map((entry, index) => { const x = chartEntries.length === 1 ? 300 : 30 + index * (540 / (chartEntries.length - 1)); const y = 145 - ((entry.weightKg - chartMin) / (chartMax - chartMin || 1)) * 110; return <circle key={entry.date} cx={x} cy={y} r="4" />; })}</svg><div className="np-weight-chart-dates">{chartEntries.map((entry) => <span key={entry.date}>{new Date(`${entry.date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>)}</div></div> : <div className="np-weight-chart-empty">{chartEntries.length === 1 ? "Add another check-in later to see your trend line." : "Save a check-in to start your trend. Check-ins stay on this device."}</div>}</section>

      <section className="np-insight-overview">
        <div className="np-overview-heading"><div><span className="np-eyebrow">YOUR WEEK AT A GLANCE</span><h2>Good things are adding up</h2></div><span className="np-period-pill"><span /> Last 7 days</span></div>
        <div className="np-insight-cards">
          <article className="np-calorie-card"><div className="np-card-top"><span>Daily energy</span><span className="np-card-icon orange"><Icon name="flame" /></span></div><div className="np-calorie-flex"><div><strong>{formatNumber(props.totals.calories)}</strong><small>of {formatNumber(dailyGoal)} kcal goal</small></div><div className="np-progress-ring" style={{ "--progress": `${caloriesProgress}%` } as CSSProperties}><div><b>{caloriesProgress}%</b><span>today</span></div></div></div><div className="np-inline-progress"><i style={{ width: `${caloriesProgress}%` }} /></div><p className="np-card-foot">{props.totals.calories >= dailyGoal ? "You’ve reached your daily energy target." : `${formatNumber(dailyGoal - props.totals.calories)} kcal to your daily target`}</p></article>
          <article className="np-week-card"><div className="np-card-top"><span>Weekly rhythm</span><span className="np-card-icon mint"><Icon name="insights" /></span></div><div className="np-week-number"><strong>{props.weekCalories ? formatNumber(Math.round(props.weekCalories / 7)) : "0"}</strong><small>average kcal / day</small></div><div className="np-mini-bars" aria-label="Calories logged by day">{props.weekDays.map((day) => <div key={day.date.toISOString()} className="np-mini-day"><span className="np-bar-track"><i className={day.today ? "today" : ""} style={{ height: `${Math.max(5, Math.round((day.calories / maxCalories) * 100))}%` }} /></span><small className={day.today ? "today-label" : ""}>{day.date.toLocaleDateString(undefined, { weekday: "narrow" })}</small></div>)}</div><p className="np-card-foot">Most logged: {maxDay?.date.toLocaleDateString(undefined, { weekday: "long" }) || "—"}</p></article>
          <article className="np-consistency-card"><div className="np-card-top"><span>Steady steps</span><span className="np-card-icon violet"><Icon name="target" /></span></div><div className="np-consistency-number"><strong>{props.daysOnGoal}<small>/7</small></strong><span>days near your<br />daily calorie goal</span></div><div className="np-week-dots">{props.weekDays.map((day) => <span key={day.date.toISOString()} className={`${day.count ? "filled" : ""} ${day.today ? "is-today" : ""}`} title={`${day.date.toLocaleDateString()}: ${formatNumber(day.calories)} kcal`} />)}</div><p className="np-card-foot">Consistency is built one meal at a time.</p></article>
        </div>
      </section>

      <section className="np-macro-strip"><div className="np-macro-intro"><span className="np-eyebrow">YOUR PERSONAL DAILY GOALS</span><h3>Your macro mix</h3><p>Daily goals update from your profile and appear in the Food Log.</p></div><MacroCard label="Protein" value={props.totals.protein} weekValue={props.weeklyProtein} target={props.targets.protein} color="blue" icon="◈" /><MacroCard label="Carbohydrates" value={props.totals.carbs} weekValue={props.weeklyCarbs} target={props.targets.carbs} color="amber" icon="✳" /><MacroCard label="Healthy fats" value={props.totals.fat} weekValue={props.weeklyFat} target={props.targets.fat} color="rose" icon="◉" /><MacroCard label="Fiber" value={props.totals.fiber} weekValue={props.weeklyFiber} target={props.targets.fiber} color="mint" icon="❋" /></section>

      <section className="np-insight-columns">
        <article className="np-planner-card"><div className="np-card-heading"><span className="np-card-icon planner"><Icon name="sparkle" /></span><div><span className="np-eyebrow">A PLAN THAT FITS YOU</span><h3>What sounds good?</h3><p>Recipes that start with what you have.</p></div></div><form className="np-planner-form" onSubmit={props.planMeals}><label htmlFor="planner-goal">I’m looking for</label><select id="planner-goal" value={props.plannerGoal} onChange={(event) => props.setPlannerGoal(event.target.value)}><option value="balanced">Something balanced</option><option value="protein">A protein-rich meal</option><option value="muscle">A muscle-building meal</option><option value="vegetarian">A plant-forward meal</option><option value="lighter">Something light</option></select><div className="np-ingredient-label-row"><label htmlFor="planner-ingredient">I have these ingredients</label>{(props.plannerIngredients.length > 0 || props.plannerIngredient) && <button className="np-clear-ingredients" type="button" onClick={() => { props.setPlannerIngredient(""); props.setPlannerIngredients([]); }}>Clear</button>}</div>{props.plannerIngredients.length > 0 && <div className="np-selected-ingredients" aria-label="Selected ingredients">{props.plannerIngredients.map((ingredient) => <span className="np-ingredient-chip" key={ingredient}>{ingredient}<button type="button" aria-label={`Remove ${ingredient}`} onClick={() => props.setPlannerIngredients((current) => current.filter((item) => item !== ingredient))}><Icon name="close" size={13} /></button></span>)}</div>}<div className="np-ingredient-picker"><div className="np-planner-input"><Icon name="search" size={18} /><input id="planner-ingredient" role="combobox" aria-autocomplete="list" aria-expanded={ingredientMenuOpen && ingredientSuggestions.length > 0} aria-controls="planner-ingredient-options" value={props.plannerIngredient} onFocus={() => setIngredientMenuOpen(true)} onBlur={() => window.setTimeout(() => setIngredientMenuOpen(false), 120)} onKeyDown={(event) => { if (event.key === "Enter" && ingredientSuggestions.length) { event.preventDefault(); addPlannerIngredient(ingredientSuggestions[0]); } if (event.key === "Escape") setIngredientMenuOpen(false); }} onChange={(event) => { props.setPlannerIngredient(event.target.value); setIngredientMenuOpen(true); }} placeholder={ingredientListLoading ? "Loading ingredients…" : "Try chickpeas, tomato, chicken…"} autoComplete="off" /><button className="np-planner-submit" type="submit" disabled={props.plannerLoading}><span>{props.plannerLoading ? "Finding…" : "Find meals"}</span><Icon name="arrow" size={17} /></button></div>{ingredientMenuOpen && ingredientSuggestions.length > 0 && <div id="planner-ingredient-options" className="np-ingredient-suggestions" role="listbox" aria-label="MealDB ingredient suggestions">{ingredientSuggestions.map((ingredient) => <button type="button" role="option" aria-selected="false" key={ingredient} onMouseDown={(event) => event.preventDefault()} onClick={() => addPlannerIngredient(ingredient)}><Icon name="plus" size={15} />{ingredient}</button>)}</div>}</div><small>{props.plannerIngredients.length ? "Add another ingredient, then find meals that include every selected ingredient." : "Choose ingredients from MealDB suggestions to find recipes that include them."}</small></form>
          {props.plannerLoading && <div className="np-planner-loading"><span className="np-spinner" />Finding your next favorite…</div>}
          {props.plannerMeals.length > 0 && <div className="np-planner-results"><div className="np-results-heading"><strong>Made for your mood</strong><span>{props.plannerMeals.length} ideas</span></div>{props.plannerMeals.map(({ meal, matchedIngredients, goalFit, fitType }) => <button className="np-planner-recipe" key={meal.idMeal} onClick={() => props.openMeal(meal)}><img src={meal.strMealThumb} alt="" /><span><strong>{meal.strMeal}</strong><small>{meal.strCategory || "Recipe idea"} · {meal.strArea || "All cuisines"} · Includes {matchedIngredients.length} selected ingredients</small><em className={`np-goal-fit ${fitType}`}>{goalFit}</em></span><Icon name="arrow" size={16} /></button>)}</div>}
        </article>

        <article className="np-habit-card"><div className="np-card-heading"><span className="np-card-icon habit"><Icon name="sparkle" /></span><div><span className="np-eyebrow">KIND OBSERVATIONS</span><h3>Your patterns</h3><p>Little signals from your last seven days.</p></div></div>{props.weekEntries.length ? <div className="np-habit-list"><div className="np-habit-row"><span className="np-habit-symbol green"><Icon name="fork" size={17} /></span><div><strong>You’re building a meal rhythm</strong><p>{cadence} meals on each day you logged food. Small, steady steps count.</p></div></div><div className="np-habit-row"><span className="np-habit-symbol blue"><Icon name="target" size={17} /></span><div><strong>{recentProtein ? `${recentProtein}g protein on an average logged meal` : "Add a few nutrition-rich meals"}</strong><p>{recentProtein ? "Try pairing plants and protein sources to add variety to your plate." : "Add meals with nutrition estimates to unlock more personal insights."}</p></div></div><div className="np-habit-note"><Icon name="book" size={16} /><span>Patterns are based on your own food log and are here to guide, not judge.</span></div></div> : <div className="np-habit-empty"><div className="np-empty-orb"><Icon name="sparkle" size={23} /></div><strong>Your story starts with a meal</strong><p>Log a few recipes and we’ll help you notice your habits, celebrate your consistency, and find your next small step.</p></div>}</article>
      </section>

      <section className="np-learn-section"><div className="np-learn-heading"><div><span className="np-eyebrow">A FEW THINGS TO KNOW</span><h2>Good food, made simpler</h2><p>Friendly reminders for feeling your best, one plate at a time.</p></div><span className="np-learn-badge"><Icon name="book" size={16} /> 1 minute read</span></div><div className="np-learn-grid"><article className="np-learn-card plate"><div className="np-plate-illustration" role="img" aria-label="Balanced plate: half vegetables, one quarter protein, one quarter grains"><span className="vegetables"><b>½</b><small>Vegetables</small></span><span className="plate-protein"><b>¼</b><small>Protein</small></span><span className="plate-grains"><b>¼</b><small>Grains</small></span></div><span className="np-learn-label">THE BALANCED PLATE</span><h3>Color makes a difference</h3><p>Try filling half your plate with colorful vegetables, then add a protein and a grain you enjoy.</p></article><article className="np-learn-card protein"><div className="np-learn-illustration"><span><i><Icon name="sprout" size={21} /></i>Beans</span><span><i><Icon name="target" size={21} /></i>Eggs</span><span><i><Icon name="fish" size={21} /></i>Fish</span></div><span className="np-learn-label">A LITTLE PROTEIN</span><h3>Small sources add up</h3><p>Beans, eggs, yogurt, fish, tofu, and nuts can all help bring protein to your day.</p></article><article className="np-learn-card fiber"><div className="np-learn-illustration"><span><i><Icon name="apple" size={21} /></i>Fruit</span><span><i><Icon name="leaf" size={21} /></i>Vegetables</span><span><i><Icon name="pasta" size={21} /></i>Whole grains</span></div><span className="np-learn-label">FIBER & VARIETY</span><h3>Make room for variety</h3><p>Whole grains, fruits, vegetables, and legumes offer fiber and a wider mix of nutrients.</p></article></div></section>
    </div>
  );
}

function MacroCard({ label, value, weekValue, target, color, icon }: { label: string; value: number; weekValue: number; target: number; color: string; icon: string }) {
  const progress = Math.min(100, Math.round((value / target) * 100));
  return <article className={`np-macro-card ${color}`}><div className="np-macro-card-top"><span className="np-macro-icon">{icon}</span><span className="np-macro-progress">{progress}%</span></div><strong>{label}</strong><div className="np-macro-values"><b>{formatNumber(value)}<small>g today</small></b><span>{formatNumber(weekValue)}g this week</span></div><div className="np-macro-track"><i style={{ width: `${progress}%` }} /></div></article>;
}

function FoodLogPage({ entries, todayEntries, totals, targets, weekDays, weekCalories, weekEntryCount, daysOnGoal, removeEntry, clearLog, goMeals }: {
  entries: FoodEntry[]; todayEntries: FoodEntry[]; totals: { calories: number; protein: number; carbs: number; fat: number; fiber: number; sodium: number }; targets: DailyTargets;
  weekDays: { date: Date; calories: number; count: number; today: boolean }[]; weekCalories: number; weekEntryCount: number; daysOnGoal: number;
  removeEntry: (id: string) => void; clearLog: () => void; goMeals: () => void;
}) {
  const nutrientTargets = [{ label: "Calories", key: "calories" as const, target: targets.calories, color: "emerald", unit: "kcal" }, { label: "Protein", key: "protein" as const, target: targets.protein, color: "blue", unit: "g" }, { label: "Carbs", key: "carbs" as const, target: targets.carbs, color: "amber", unit: "g" }, { label: "Fat", key: "fat" as const, target: targets.fat, color: "violet", unit: "g" }, { label: "Fiber", key: "fiber" as const, target: targets.fiber, color: "emerald", unit: "g" }, { label: "Sodium", key: "sodium" as const, target: targets.sodiumMax, color: "blue", unit: "mg" }];
  const today = new Date();
  return <div className="np-page np-foodlog-page">
    <section className="np-daily-hero"><div className="np-foodlog-hero-title"><Icon name="log" size={25} /><div><h2>Daily Food Log</h2><p>Track and monitor your daily nutrition intake</p></div></div><div className="np-foodlog-hero-date"><span>Today</span><strong>{today.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</strong></div></section>
    <section className="np-foodlog-today-panel">
      <div className="np-foodlog-panel-heading"><Icon name="flame" size={21} /><h2>Today&apos;s Nutrition</h2></div>
      <div className="np-log-macros">{nutrientTargets.map((target) => { const progress = Math.min(100, Math.round((totals[target.key] / target.target) * 100)); return <article className={`np-log-macro ${target.color}`} key={target.key}><div className="np-log-macro-label"><span>{target.label}</span><span>{progress}%</span></div><div className="np-log-track"><i style={{ width: `${progress}%` }} /></div><div className="np-log-macro-value"><b>{formatNumber(totals[target.key])} {target.unit}</b><span>{target.key === "sodium" ? `${formatNumber(targets.sodiumMin)}–${formatNumber(targets.sodiumMax)} mg` : `/ ${formatNumber(target.target)} ${target.unit}`}</span></div></article>; })}</div>
      <div className="np-foodlog-items-heading"><h3>Logged Items ({todayEntries.length})</h3>{entries.length > 0 && <button className="np-text-button np-danger-text" onClick={clearLog}>Clear all</button>}</div>
      {todayEntries.length ? <div className="np-log-items">{todayEntries.map((entry) => <LogItem key={entry.id} entry={entry} remove={() => removeEntry(entry.id)} />)}</div> : <div className="np-foodlog-empty"><span className="np-foodlog-empty-icon"><Icon name="fork" size={27} /></span><strong>No food logged today</strong><p>Start tracking your nutrition by logging meals</p><button className="np-primary-button" onClick={goMeals}><Icon name="plus" size={18} /> Browse Recipes</button></div>}
    </section>
    <section className="np-week-summary np-foodlog-weekly"><div className="np-foodlog-panel-heading"><Icon name="log" size={20} /><h2>Weekly Overview</h2></div><div className="np-foodlog-week-grid">{weekDays.map((day) => <div className={`np-foodlog-day ${day.today ? "is-today" : ""}`} key={day.date.toISOString()}><span>{day.date.toLocaleDateString(undefined, { weekday: "short" })}</span><strong>{day.date.getDate()}</strong><b>{formatNumber(day.calories)}</b><small>kcal</small></div>)}</div></section>
    <section className="np-foodlog-week-stats"><article><span className="np-foodlog-stat-icon green"><Icon name="insights" size={20} /></span><div><span>Weekly Average</span><strong>{formatNumber(Math.round(weekCalories / 7))} kcal</strong></div></article><article><span className="np-foodlog-stat-icon blue"><Icon name="fork" size={20} /></span><div><span>Total Items This Week</span><strong>{weekEntryCount} items</strong></div></article><article><span className="np-foodlog-stat-icon violet"><Icon name="target" size={20} /></span><div><span>Days On Goal</span><strong>{daysOnGoal} / 7</strong></div></article></section>
  </div>;
}

function LogItem({ entry, remove }: { entry: FoodEntry; remove: () => void }) {
  return <div className="np-log-item"><img src={entry.image} alt="" /><div className="np-log-item-main"><strong>{entry.name}</strong><span>{entry.servings} {entry.servings === 1 ? "serving" : "servings"} · {new Date(entry.loggedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span><div className="np-log-pills"><span>{formatNumber(entry.protein)}g protein</span><span>{formatNumber(entry.carbs)}g carbs</span><span>{formatNumber(entry.fat)}g fat</span><span>{formatNumber(entry.fiber || 0)}g fiber</span><span>{formatNumber(entry.sodium || 0)}mg sodium</span></div></div><strong className="np-log-calories">{formatNumber(entry.calories)}<small> kcal</small></strong><button className="np-remove-entry" aria-label={`Remove ${entry.name}`} onClick={remove}><Icon name="trash" size={16} /></button></div>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="np-empty-state"><div className="np-empty-orb"><Icon name="apple" size={25} /></div><strong>{title}</strong><p>{text}</p>{action}</div>;
}

