"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { addFoodEntry, addWeightCheckIn, clearFoodLog, removeFoodEntry, resetAllData, setConsent, setHydration, setUserProfile, type AppDispatch, type FoodEntry, type RootState, type UserNutritionProfile, type WeightCheckIn } from "../lib/store";
import { analyzeMeal, filterMeals, getAreasWithMeals, getCategories, getIngredients, getMeal, getMealBySlug, searchMeals, slugifyMeal, type Meal, type Nutrition } from "../lib/mealdb";
import { ConsentDialog, PhotoLogModal, VoiceLogModal } from "./multimedia-logging";
import { Icon, getDailyTargets, sameDay, type Category, type PlannerResult } from "./ui-primitives";
import { RecipeDetail } from "./RecipeDetail";
import { MealsView } from "./MealsView";
import { InsightsView } from "./InsightsView";
import { FoodLogView } from "./FoodLogView";
import { hydrationReminderKey } from "../lib/insightRules";

type Page = "meals" | "insights" | "foodlog";






















function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="np-page-title"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}







export function NutriPlanApp() {
  const router = useRouter();
  const pathname = usePathname();
  const routeSlug = pathname.startsWith("/meal/") ? decodeURIComponent(pathname.slice("/meal/".length)) : "";
  const dispatch = useDispatch<AppDispatch>();
  const { foodLog, userProfile, weightCheckIns, hasHydrated, consent, hydrationMl: savedHydrationMl, hydrationDate } = useSelector((state: RootState) => state.nutrition);
  const [page, setPage] = useState<Page>("meals");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileSetupOpen, setProfileSetupOpen] = useState(false);
  const [mediaDialog, setMediaDialog] = useState<"photo" | "voice" | "consent-photo" | "consent-voice" | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(false);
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
  const hydrationMl = hydrationDate === hydrationReminderKey(today) ? savedHydrationMl : 0;
  const nav = [
    { key: "meals" as const, label: "Meals & Recipes", icon: "meals" },
    { key: "insights" as const, label: "Insights & Planner", icon: "insights" },
    { key: "foodlog" as const, label: "Food Log", icon: "log" },
  ];

  useEffect(() => { setVoiceSupported(Boolean(window.isSecureContext && typeof MediaRecorder !== "undefined")); }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    const key = `nutriplan:hydration-reminder:${hydrationReminderKey(today)}`;
    if (hydrationMl < 1500 && !sessionStorage.getItem(key)) {
      toast.info("A gentle reminder: log your water if you’ve had a drink today.");
      sessionStorage.setItem(key, "shown");
    }
  }, [hasHydrated, hydrationDate, hydrationMl, today]);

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

  const requestMediaLog = (kind: "photo" | "voice") => {
    if (!consent[kind]) setMediaDialog(`consent-${kind}`);
    else setMediaDialog(kind);
  };
  const acceptMediaConsent = () => {
    const kind = mediaDialog === "consent-photo" ? "photo" : "voice";
    dispatch(setConsent({ ...consent, [kind]: true }));
    setMediaDialog(kind);
  };
  const addMediaEntry = (draft: { meal: Meal; nutrition: Nutrition | null; servings: number; name?: string }) => {
    const estimate = draft.nutrition;
    const amount = draft.servings;
    dispatch(addFoodEntry({
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      loggedAt: new Date().toISOString(), name: draft.name || draft.meal.strMeal, image: draft.meal.strMealThumb, servings: amount,
      calories: (estimate?.caloriesPerServing || 0) * amount, protein: (estimate?.protein || 0) * amount,
      carbs: (estimate?.carbs || 0) * amount, fat: (estimate?.fat || 0) * amount, fiber: (estimate?.fiber || 0) * amount,
      sugar: (estimate?.sugar || 0) * amount, sodium: (estimate?.sodium || 0) * amount,
    }));
    toast.success(`${draft.name || draft.meal.strMeal} logged${estimate ? " with a nutrition estimate" : " without a nutrition estimate"}.`);
  };
  const deleteAllData = () => {
    if (!window.confirm("Delete all NutriPlan data saved on this device? This cannot be undone.")) return;
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("nutriplan:")) localStorage.removeItem(key);
    }
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith("nutriplan:")) sessionStorage.removeItem(key);
    }
    dispatch(resetAllData());
    toast.success("All NutriPlan data has been deleted from this device.");
  };
  const openPlannerForGoal = (goal: string) => { setPlannerGoal(goal); setPage("insights"); window.setTimeout(() => document.getElementById("np-planner")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); };
  const applyRecommendedCalories = (calories: number) => {
    if (!userProfile || !window.confirm(`Apply an estimated target of ${Math.max(1200, calories)} kcal/day? This is general wellness guidance and can be changed later.`)) return;
    const safeTarget = Math.max(1200, calories);
    dispatch(setUserProfile({ ...userProfile, calorieTargetAdjustment: (userProfile.calorieTargetAdjustment || 0) + (safeTarget - dailyTargets.calories) }));
    toast.success(`Your estimated target is now ${safeTarget} kcal/day.`);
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
        <nav className="np-nav">{nav.map((item) => <button key={item.key} className={`np-nav-item ${page === item.key ? "active" : ""}`} onClick={() => changePage(item.key)}><Icon name={item.icon} /><span>{item.label}</span></button>)}<a className="np-nav-item np-brief-link" href="/brief"><Icon name="book" /><span>Project Brief</span></a></nav>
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

        {routeSlug ? routeMeal ? <RecipeDetail key={routeSlug} meal={routeMeal} nutrition={nutrition} loading={nutritionLoading} servings={servings} setServings={setServings} logMeal={logMeal} back={() => router.push("/")} /> : <div className="np-page np-recipe-loading">{!routeError && <span className="np-loading-ring" aria-hidden="true" />}<strong>{routeError || "Loading recipe details…"}</strong>{routeError && <button className="np-outline-button" onClick={() => router.push("/")}>Back to recipes</button>}</div> : <>
          {page === "meals" && <MealsView meals={meals} categories={categories} areas={areas} loading={loading} query={query} setQuery={setQuery} activeAreas={activeAreas} chooseArea={chooseArea} activeCategory={activeCategory} chooseCategory={chooseCategory} visibleAreaCount={visibleAreaCount} setVisibleAreaCount={setVisibleAreaCount} showAllCategories={showAllCategories} setShowAllCategories={setShowAllCategories} view={view} setView={setView} compareIds={compareIds} toggleCompare={toggleCompare} comparison={comparison} clearComparison={() => setCompareIds([])} openMeal={openMeal} onLogByPhoto={() => requestMediaLog("photo")} onLogByVoice={() => requestMediaLog("voice")} voiceSupported={voiceSupported} />}
          {page === "foodlog" && <FoodLogView entries={foodLog} todayEntries={todayEntries} totals={todayTotals} targets={dailyTargets} weekDays={weekDays} weekCalories={weeklyCalories} weekEntryCount={weekEntries.length} daysOnGoal={daysOnGoal} removeEntry={(id) => { dispatch(removeFoodEntry(id)); toast.success("Meal removed from your log."); }} clearLog={() => { if (!foodLog.length) return; if (window.confirm("Clear all logged meals? This cannot be undone.")) { dispatch(clearFoodLog()); toast.success("Your food log has been cleared."); } }} goMeals={() => changePage("meals")} onLogByPhoto={() => requestMediaLog("photo")} onLogByVoice={() => requestMediaLog("voice")} voiceSupported={voiceSupported} hydrationMl={hydrationMl} onAddWater={() => dispatch(setHydration({ date: hydrationReminderKey(new Date()), ml: hydrationMl + 250 }))} />}
          {page === "insights" && <InsightsView totals={todayTotals} todayCount={todayEntries.length} weekDays={weekDays} weekCalories={weeklyCalories} weekEntries={weekEntries} foodEntries={foodLog} weeklyProtein={weeklyProtein} weeklyCarbs={weeklyCarbs} weeklyFat={weeklyFat} weeklyFiber={weeklyFiber} daysOnGoal={daysOnGoal} plannerIngredient={plannerIngredient} setPlannerIngredient={setPlannerIngredient} plannerIngredients={plannerIngredients} setPlannerIngredients={setPlannerIngredients} plannerGoal={plannerGoal} setPlannerGoal={setPlannerGoal} plannerMeals={plannerMeals} plannerLoading={plannerLoading} planMeals={planMeals} openMeal={openMeal} userProfile={userProfile} targets={dailyTargets} weightCheckIns={weightCheckIns} hydrationMl={hydrationMl} onAddWater={() => dispatch(setHydration({ date: hydrationReminderKey(new Date()), ml: hydrationMl + 250 }))} onOpenPlanner={openPlannerForGoal} onApplyCalories={applyRecommendedCalories} recordWeight={(weightKg) => { const now = new Date(); const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; dispatch(addWeightCheckIn({ date, weightKg })); toast.success("Weight check-in saved."); }} saveProfile={(profile) => { dispatch(setUserProfile(profile)); toast.success("Your nutrition profile has been saved."); }} onDeleteAllData={deleteAllData} />}
        </>}
      </main>
      {profileSetupOpen && hasHydrated && !userProfile && <ProfileSetupDialog onDismiss={() => setProfileSetupOpen(false)} onSave={(profile) => { dispatch(setUserProfile(profile)); setProfileSetupOpen(false); toast.success("Your nutrition profile has been saved."); }} />}
      {mediaDialog === "consent-photo" || mediaDialog === "consent-voice" ? <ConsentDialog onAccept={acceptMediaConsent} onCancel={() => setMediaDialog(null)} /> : null}
      {mediaDialog === "photo" && <PhotoLogModal candidateMeals={meals} onClose={() => setMediaDialog(null)} onLog={(draft) => { addMediaEntry(draft); setMediaDialog(null); setPage("foodlog"); }} />}
      {mediaDialog === "voice" && <VoiceLogModal onClose={() => setMediaDialog(null)} onLog={(draft) => { addMediaEntry(draft); setMediaDialog(null); setPage("foodlog"); }} />}
    </div>
  );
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













