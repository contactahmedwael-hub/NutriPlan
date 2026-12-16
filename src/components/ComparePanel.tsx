"use client";
import type { Meal, Nutrition } from "../lib/mealdb";
import { Icon, formatNumber } from "./ui-primitives";

export function ComparePanel(props: { compareIds: string[]; comparison: { meal: Meal; nutrition: Nutrition | null }[]; clearComparison: () => void }) {
  return (props.compareIds.length > 0 && <section className="np-compare-panel"><div className="np-compare-copy"><span className="np-compare-icon"><Icon name="insights" /></span><div><strong>Compare two meals</strong><p>Choose up to two recipes to see estimated nutrition per serving.</p></div></div><button className="np-text-button" onClick={props.clearComparison}>Clear selection</button>
          {props.compareIds.length > 0 && <p className="np-compare-progress">{props.compareIds.length} of 2 meals selected</p>}
          {props.compareIds.length === 2 && !props.comparison.length && <div className="np-planner-loading"><span className="np-spinner" />Loading both nutrition estimates…</div>}
          {props.comparison.length > 0 && <div className="np-meal-comparison">{props.comparison.map(({ meal, nutrition }) => <div className="np-comparison-card" key={meal.idMeal}><img src={meal.strMealThumb} alt="" /><div className="np-comparison-title"><strong>{meal.strMeal}</strong><small>{"Per serving"}</small></div>{nutrition ? <div className="np-comparison-nutrients"><span><b>{formatNumber(nutrition.caloriesPerServing)}</b> kcal</span><span><b>{formatNumber(nutrition.protein)}g</b> protein</span><span><b>{formatNumber(nutrition.carbs)}g</b> carbs</span><span><b>{formatNumber(nutrition.fat)}g</b> fat</span></div> : <span className="np-muted">Nutrition estimate unavailable</span>}</div>)}</div>}
        </section>  );
}

