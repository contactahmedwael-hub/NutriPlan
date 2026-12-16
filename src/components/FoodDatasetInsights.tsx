"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import type { FoodEntry, WeightCheckIn } from "../lib/store";
import { proteinWeightCorrelation } from "../lib/analytics";

type DatasetStats = {
  source: string;
  generatedOn: string;
  count: number;
  countsByCategory: { category: string; count: number }[];
  nutrients: Record<string, { mean: number; median: number }>;
  correlationMatrix: { nutrients: string[]; values: number[][] };
  calorieHistogram: { range: string; min: number; max: number | null; count: number }[];
  categoryMacros: { category: string; count: number; protein: number; carbs: number; fat: number }[];
  proteinCalories: { name: string; category: string; protein: number; calories: number }[];
};

function relationLabel(correlation: number) {
  const strength = Math.abs(correlation) < 0.2 ? "little linear" : Math.abs(correlation) < 0.5 ? "a modest" : "a strong";
  const direction = correlation > 0.05 ? "positive" : correlation < -0.05 ? "negative" : "near-zero";
  return `${strength} ${direction} association`;
}

export function FoodDatasetInsights({ entries, weights }: { entries: FoodEntry[]; weights: WeightCheckIn[] }) {
  const [stats, setStats] = useState<DatasetStats | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const userCorrelation = useMemo(() => proteinWeightCorrelation(entries, weights), [entries, weights]);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch("/api/dataset-stats", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Dataset insights could not load (${response.status}).`);
        return response.json() as Promise<DatasetStats>;
      })
      .then((data) => setStats(data))
      .catch((reason: Error) => { if (reason.name !== "AbortError") setError(reason.message || "Dataset insights are unavailable."); });
    return () => controller.abort();
  }, [retry]);

  const categoryWithMostProtein = useMemo(() => stats?.categoryMacros.reduce((best, category) => category.protein > best.protein ? category : best, stats.categoryMacros[0]), [stats]);
  const busiestCalorieRange = useMemo(() => stats?.calorieHistogram.reduce((best, bin) => bin.count > best.count ? bin : best, stats.calorieHistogram[0]), [stats]);
  const proteinIndex = stats?.correlationMatrix.nutrients.indexOf("protein") ?? -1;
  const calorieIndex = stats?.correlationMatrix.nutrients.indexOf("calories") ?? -1;
  const datasetCorrelation = proteinIndex >= 0 && calorieIndex >= 0 ? stats?.correlationMatrix.values[proteinIndex]?.[calorieIndex] ?? 0 : 0;

  return <section className="np-dataset-section" aria-labelledby="np-dataset-title" aria-busy={!stats && !error}>
    <div className="np-dataset-heading"><div><span className="np-eyebrow">USDA FOODDATA CENTRAL · SR LEGACY</span><h2 id="np-dataset-title">Food Dataset Insights</h2><p>Nutrition per 100 g across {stats ? `${stats.count.toLocaleString()} cleaned foods` : "the cleaned food sample"}.</p></div>{stats && <span className="np-dataset-count">{stats.count.toLocaleString()} FOODS</span>}</div>
    {error && <div className="np-dataset-state" role="alert"><p>{error}</p><button className="np-outline-button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
    {!stats && !error && <div className="np-dataset-state" role="status">Loading USDA dataset insights…</div>}
    {stats && <div className="np-dataset-grid">
      <article className="np-analytics-card np-dataset-card"><div className="np-chart-heading"><div><span className="np-eyebrow">ENERGY DISTRIBUTION</span><h3>Calories per 100 g</h3></div></div><div className="np-chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.calorieHistogram} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="range" tick={{ fontSize: 10 }} interval={0} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip formatter={(value) => [`${Number(value).toLocaleString()} foods`, "Count"]} labelFormatter={(label) => `${label} kcal / 100 g`} /><Bar dataKey="count" name="Foods" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div><p className="np-dataset-insight">The most represented band is <strong>{busiestCalorieRange?.range} kcal/100 g</strong> ({busiestCalorieRange?.count.toLocaleString()} foods).</p></article>
      <article className="np-analytics-card np-dataset-card np-user-correlation"><div className="np-chart-heading"><div><span className="np-eyebrow">YOUR FOOD LOG</span><h3>Protein & weight trend</h3></div><span className="np-dataset-personal">PERSONAL</span></div>{userCorrelation ? <><div className="np-correlation-value">r = {userCorrelation.correlation > 0 ? "+" : ""}{userCorrelation.correlation.toFixed(2)}</div><p className="np-dataset-insight">Across {userCorrelation.intervals} check-in intervals, higher average protein intake coincided with a {userCorrelation.correlation > 0.05 ? "higher" : userCorrelation.correlation < -0.05 ? "lower" : "similar"} weekly weight-change rate. This is a small observational sample, not evidence of cause.</p><small>Average protein: {Math.round(userCorrelation.averageProtein)} g per logged day · weight rate: {userCorrelation.averageWeightChangePerWeek.toFixed(2)} kg/week</small></> : <div className="np-user-correlation-empty"><strong>Not enough personal data yet</strong><p>For a cautious correlation estimate, log food on at least three days between four weight check-ins spaced at least a week apart. Correlation does not show cause.</p></div>}</article>
      <article className="np-analytics-card np-dataset-card np-dataset-wide"><div className="np-chart-heading"><div><span className="np-eyebrow">CATEGORY COMPARISON · GRAMS PER 100 G</span><h3>Average macros by USDA food category</h3></div></div><div className="np-chart-area np-category-macro-chart" style={{ height: Math.max(430, stats.categoryMacros.length * 27) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.categoryMacros} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="category" width={180} interval={0} tick={{ fontSize: 10 }} /><Tooltip formatter={(value) => [`${Number(value).toFixed(1)} g / 100 g`, "Average"]} /><Bar dataKey="protein" name="Protein" fill="#2563eb" radius={[0, 3, 3, 0]} /><Bar dataKey="carbs" name="Carbohydrates" fill="#f59e0b" radius={[0, 3, 3, 0]} /><Bar dataKey="fat" name="Fat" fill="#e879a9" radius={[0, 3, 3, 0]} /></BarChart></ResponsiveContainer></div><p className="np-dataset-insight">Among categories, <strong>{categoryWithMostProtein?.category}</strong> has the highest average protein ({categoryWithMostProtein?.protein.toFixed(1)} g/100 g).</p></article>
      <article className="np-analytics-card np-dataset-card np-dataset-wide"><div className="np-chart-heading"><div><span className="np-eyebrow">FOOD-LEVEL RELATIONSHIP</span><h3>Protein versus calories</h3></div></div><div className="np-chart-area"><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 12, right: 20, bottom: 5, left: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" dataKey="protein" name="Protein" unit=" g" tick={{ fontSize: 10 }} label={{ value: "Protein (g / 100 g)", position: "insideBottom", offset: -2, fontSize: 10 }} /><YAxis type="number" dataKey="calories" name="Calories" unit=" kcal" tick={{ fontSize: 10 }} /><Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(value, name) => [`${Number(value).toFixed(1)} ${name === "Protein" ? "g" : "kcal"} / 100 g`, name]} labelFormatter={(_, payload) => payload?.[0]?.payload?.name || "USDA food"} /><Scatter name="USDA foods" data={stats.proteinCalories} fill="#10b981" fillOpacity={0.48} r={3} /></ScatterChart></ResponsiveContainer></div><p className="np-dataset-insight">Protein and calories have {relationLabel(datasetCorrelation)} in this sample (Pearson r = {datasetCorrelation.toFixed(2)}); this describes association, not cause.</p></article>
    </div>}
  </section>;
}
