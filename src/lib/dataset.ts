import type { Meal, Nutrition } from "./mealdb";

export type DatasetFood = {
  fdcId: number;
  name: string;
  category: string;
  nutritionPer100g: { calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; sodium: number };
  coverage: string[];
};

export async function searchNutritionFoods(query: string): Promise<DatasetFood[]> {
  const normalized = query.trim();
  if (!normalized) return [];
  const response = await fetch(`/api/foods?query=${encodeURIComponent(normalized)}`);
  if (!response.ok) throw new Error(`Food dataset search failed (${response.status}).`);
  const result = await response.json() as { foods?: DatasetFood[]; error?: string };
  if (!Array.isArray(result.foods)) throw new Error(result.error || "Food dataset returned an invalid response.");
  return result.foods;
}

export function datasetFoodMatch(food: DatasetFood): { meal: Meal; nutrition: Nutrition } {
  return {
    meal: { idMeal: `fdc_${food.fdcId}`, strMeal: food.name, strMealThumb: "", strCategory: food.category, strArea: "USDA FoodData Central" },
    nutrition: {
      caloriesPerServing: food.nutritionPer100g.calories,
      protein: food.nutritionPer100g.protein,
      carbs: food.nutritionPer100g.carbs,
      fat: food.nutritionPer100g.fat,
      fiber: food.nutritionPer100g.fiber,
      sugar: food.nutritionPer100g.sugar,
      sodium: food.nutritionPer100g.sodium,
      servings: 1,
    },
  };
}
