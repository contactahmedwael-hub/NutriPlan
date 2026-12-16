"use client";
import { useState } from "react";
import type { Meal, Nutrition } from "../lib/mealdb";
import { Icon, formatNumber, formatNutrition } from "./ui-primitives";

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

export function RecipeDetail({ meal, nutrition, loading, servings, setServings, logMeal, back }: {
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