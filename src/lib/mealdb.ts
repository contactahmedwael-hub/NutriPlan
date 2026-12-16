export type Meal = {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strCategory?: string;
  strArea?: string;
  strInstructions?: string;
  strYoutube?: string;
  [key: string]: string | undefined;
};

const base = "https://www.themealdb.com/api/json/v1/1";

async function get(endpoint: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(`${base}${endpoint}`, { signal: controller.signal, cache: "force-cache" });
      if (response.ok) return await response.json();
      if (response.status < 500 && response.status !== 429) throw new Error(`Recipe service returned ${response.status}.`);
      lastError = new Error(`Recipe service returned ${response.status}.`);
    } catch (error) {
      lastError = error instanceof Error && error.name === "AbortError"
        ? new Error("The recipe service took too long to respond.")
        : error;
    } finally {
      clearTimeout(timeout);
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }
  if (lastError instanceof Error) throw lastError;
  throw new Error("Could not connect to the recipe service.");
}

export async function searchMeals(query: string): Promise<Meal[]> {
  const data = await get(`/search.php?s=${encodeURIComponent(query)}`);
  return data.meals || [];
}

export async function getMeal(id: string): Promise<Meal | null> {
  const data = await get(`/lookup.php?i=${encodeURIComponent(id)}`);
  return data.meals?.[0] || null;
}

export function slugifyMeal(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function getMealBySlug(slug: string): Promise<Meal | null> {
  const query = slug.replace(/-/g, " ").trim();
  const data = await get(`/search.php?s=${encodeURIComponent(query)}`);
  const meals: Meal[] = data.meals || [];
  return meals.find((meal) => slugifyMeal(meal.strMeal) === slug) || null;
}

export async function filterMeals(type: "category" | "area" | "ingredient", value: string): Promise<Meal[]> {
  const key = type === "category" ? "c" : type === "area" ? "a" : "i";
  const data = await get(`/filter.php?${key}=${encodeURIComponent(value)}`);
  return data.meals || [];
}

export async function getCategories(): Promise<{ strCategory: string; strCategoryThumb: string; strCategoryDescription: string }[]> {
  const data = await get("/categories.php");
  return data.categories || [];
}

export async function getAreas(): Promise<string[]> {
  const data = await get("/list.php?a=list");
  const uniqueAreas = new Map<string, string>();
  for (const item of data.meals || []) {
    const area = String(item.strArea || "").trim();
    if (area) uniqueAreas.set(area.toLocaleLowerCase(), area);
  }
  return [...uniqueAreas.values()].sort((a, b) => a.localeCompare(b));
}

let areasWithMealsRequest: Promise<string[]> | null = null;

export function getAreasWithMeals(): Promise<string[]> {
  if (!areasWithMealsRequest) {
    areasWithMealsRequest = (async () => {
      const areas = await getAreas();
      const available: { area: string; hasMeals: boolean | null }[] = [];
      for (let index = 0; index < areas.length; index += 6) {
        const batch = await Promise.all(areas.slice(index, index + 6).map(async (area) => {
          try {
            return { area, hasMeals: (await filterMeals("area", area)).length > 0 };
          } catch {
            // Keep the cuisine if MealDB could not verify it; only hide confirmed empty cuisines.
            return { area, hasMeals: null };
          }
        }));
        available.push(...batch);
      }
      return available.filter((entry) => entry.hasMeals !== false).map((entry) => entry.area);
    })().catch((error) => {
      areasWithMealsRequest = null;
      throw error;
    });
  }
  return areasWithMealsRequest;
}

export async function getIngredients(): Promise<string[]> {
  const data = await get("/list.php?i=list");
  const uniqueIngredients = new Map<string, string>();
  for (const item of data.meals || []) {
    const ingredient = String(item.strIngredient || "").trim();
    if (ingredient) uniqueIngredients.set(ingredient.toLocaleLowerCase(), ingredient);
  }
  return [...uniqueIngredients.values()].sort((a, b) => a.localeCompare(b));
}

export type Nutrition = { caloriesPerServing: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; sodium: number; servings: number | null };
const nutritionCache = new Map<string, Nutrition>();
const nutritionUrl = "https://nutriplan-api.vercel.app/api/nutrition/analyze";
const nutritionKey = "Ahr0UeHTUZDfdky0CemxzfLtX3Y9B1t1Gg4V9IpU";

export async function analyzeMeal(meal: Meal): Promise<Nutrition> {
  const cached = nutritionCache.get(meal.idMeal);
  if (cached) return cached;
  const ingredients = Array.from({ length: 20 }, (_, i) => {
    const ingredient = meal[`strIngredient${i + 1}`]?.trim();
    const measure = meal[`strMeasure${i + 1}`]?.trim();
    return ingredient ? [measure, ingredient].filter(Boolean).join(" ") : "";
  }).filter(Boolean);
  if (!ingredients.length) throw new Error("This recipe has no ingredients to analyze.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(nutritionUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": nutritionKey },
      body: JSON.stringify({ recipeName: meal.strMeal, ingredients }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(response.status === 429 ? "Nutrition estimates are busy right now. Try again shortly." : `Nutrition estimate failed (${response.status}).`);
    const result = await response.json();
    const data = result?.data || result?.result || result;
    const perServing = data?.perServing || data?.per_serving || data;
    const nutrition: Nutrition = {
      caloriesPerServing: Number(perServing.calories ?? perServing.caloriesPerServing ?? perServing.calories_per_serving) || 0,
      protein: Number(perServing.protein ?? perServing.protein_g) || 0,
      carbs: Number(perServing.carbs ?? perServing.carbohydrates ?? perServing.carbs_g) || 0,
      fat: Number(perServing.fat ?? perServing.fat_g) || 0,
      fiber: Number(perServing.fiber ?? perServing.fiber_g) || 0,
      sugar: Number(perServing.sugar ?? perServing.sugar_g) || 0,
      sodium: Number(perServing.sodium ?? perServing.sodium_mg) || 0,
      servings: Number(data.servings) || null,
    };
    nutritionCache.set(meal.idMeal, nutrition);
    return nutrition;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("Nutrition estimate timed out. Try again.");
    if (error instanceof TypeError) throw new Error("Nutrition service is unavailable. Check your connection.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
