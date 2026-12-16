"use client";
import type { Meal, Nutrition } from "../lib/mealdb";
import { Icon, formatNumber, EmptyState, type Category } from "./ui-primitives";
import { ComparePanel } from "./ComparePanel";

export function MealsView(props: {
  meals: Meal[]; categories: Category[]; areas: string[]; loading: boolean; query: string; setQuery: (value: string) => void;
  activeAreas: string[]; chooseArea: (area: string) => void; activeCategory: string; chooseCategory: (category: string) => void;
  visibleAreaCount: number; setVisibleAreaCount: (value: number | ((current: number) => number)) => void; showAllCategories: boolean; setShowAllCategories: (value: boolean) => void; view: "grid" | "list"; setView: (value: "grid" | "list") => void;
  compareIds: string[]; toggleCompare: (meal: Meal) => void;
  comparison: { meal: Meal; nutrition: Nutrition | null }[]; clearComparison: () => void; openMeal: (meal: Meal) => void;
  onLogByPhoto: () => void; onLogByVoice: () => void; voiceSupported: boolean;
}) {
  const categoryThemes: Record<string, string> = { Beef: "cat-red", Goat: "cat-red", Pork: "cat-red", Chicken: "cat-orange", Lamb: "cat-amber", Dessert: "cat-pink", Breakfast: "cat-amber", Pasta: "cat-amber", Miscellaneous: "cat-gray", Seafood: "cat-blue", Starter: "cat-cyan", Side: "cat-teal", Vegan: "cat-green", Vegetarian: "cat-lime" };
  const categoryIcons: Record<string, string> = { Beef: "meat", Chicken: "meat", Dessert: "dessert", Lamb: "meat", Miscellaneous: "fork", Pasta: "pasta", Pork: "meat", Seafood: "fish", Side: "carrot", Starter: "fork", Vegan: "leaf", Vegetarian: "sprout", Breakfast: "dessert", Goat: "meat" };
  const visibleAreas = props.areas.slice(0, props.visibleAreaCount);
  return (
    <div className="np-page np-meals-page">
      <div className="np-quick-log-actions np-meal-capture-actions" role="group" aria-label="Quick meal logging">
        <button className="np-meal-capture-button primary" onClick={props.onLogByPhoto}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>
          <span>Log by photo</span>
        </button>
        <button className="np-meal-capture-button secondary" onClick={props.onLogByVoice} disabled={!props.voiceSupported} title={props.voiceSupported ? "Log a meal with speech recognition" : "Voice logging needs a browser with Web Speech support, such as Chrome or Edge."}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8"/></svg>
          <span>Log by voice</span>{!props.voiceSupported && <span className="np-capture-unavailable">Unavailable</span>}
        </button>
      </div>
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
        <ComparePanel {...props} />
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
