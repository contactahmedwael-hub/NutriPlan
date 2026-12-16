import stats from "../../../data/nutrition_stats.json";

export const dynamic = "force-static";

export async function GET() {
  try {
    return Response.json(stats, { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } });
  } catch (error) {
    console.error("Food dataset stats could not be returned", error);
    return Response.json({ error: "Food dataset insights are temporarily unavailable." }, { status: 500 });
  }
}
