import foodRows from "../../../data/nutrition_clean.json";

type FoodRow = {
  fdcId: number;
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  coverage: string[];
  outlierFlags: string[];
};

const foods = foodRows as FoodRow[];
const lower = (value: string) => value.normalize("NFKC").trim().toLocaleLowerCase();

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("query") || "").trim();
    if (!query) return Response.json({ query: "", count: 0, foods: [] });

    const normalizedQuery = lower(query);
    const matches = foods
      .filter((food) => lower(food.name).includes(normalizedQuery) || lower(food.category).includes(normalizedQuery))
      .slice(0, 25)
      .map((food) => ({
        fdcId: food.fdcId,
        name: food.name,
        category: food.category,
        nutritionPer100g: {
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          fiber: food.fiber,
          sugar: food.sugar,
          sodium: food.sodium,
        },
        coverage: food.coverage,
      }));
    return Response.json({ query, count: matches.length, foods: matches }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
  } catch (error) {
    console.error("Food dataset search failed", error);
    return Response.json({ error: "Food dataset search is temporarily unavailable.", foods: [] }, { status: 500 });
  }
}
