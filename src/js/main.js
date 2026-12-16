/**
 * NutriPlan - Main Entry Point
 */

import * as api from "./api/mealdb.js";
import * as nutritionApi from "./api/nutrition.js";
import * as state from "./state/appState.js";
import * as ui from "./ui/components.js";

/* -------------------------------------------------------------------- */
/*  DOM references                                                      */
/* -------------------------------------------------------------------- */

const els = {
  loadingOverlay: document.getElementById("app-loading-overlay"),

  // Sidebar / nav
  sidebar: document.getElementById("sidebar"),
  sidebarOverlay: document.getElementById("sidebar-overlay"),
  sidebarCloseBtn: document.getElementById("sidebar-close-btn"),
  headerMenuBtn: document.getElementById("header-menu-btn"),
  navLinks: Array.from(document.querySelectorAll(".nav-link")),
  headerTitle: document.querySelector("#header h1"),
  headerSubtitle: document.querySelector("#header p"),

  // Meals - list view sections
  searchFiltersSection: document.getElementById("search-filters-section"),
  categoriesSection: document.getElementById("meal-categories-section"),
  recipesSection: document.getElementById("all-recipes-section"),
  searchInput: document.getElementById("search-input"),
  cuisinePillsRow: document.getElementById("cuisine-pills-row"),
  cuisineSeeMoreBtn: document.getElementById("cuisine-see-more-btn"),
  categoriesGrid: document.getElementById("categories-grid"),
  recipesGrid: document.getElementById("recipes-grid"),
  recipesCount: document.getElementById("recipes-count"),
  gridViewBtn: document.getElementById("grid-view-btn"),
  listViewBtn: document.getElementById("list-view-btn"),

  // Meals - detail view
  mealDetails: document.getElementById("meal-details"),
  backToMealsBtn: document.getElementById("back-to-meals-btn"),
  heroImg: document.querySelector("#meal-details .relative.h-80 img"),
  heroTitle: document.querySelector("#meal-details h1"),
  heroBadges: document.querySelector(
    "#meal-details .absolute.bottom-0 .flex.items-center.gap-3",
  ),
  heroServings: document.getElementById("hero-servings"),
  heroCalories: document.getElementById("hero-calories"),
  logMealBtn: document.getElementById("log-meal-btn"),
  ingredientsList: document.querySelector(
    "#meal-details .grid.grid-cols-1.md\\:grid-cols-2.gap-3",
  ),
  ingredientsCount: document.querySelector("#meal-details h2 .ml-auto"),
  instructionsList: document.querySelector("#meal-details .space-y-4"),
  videoContainer: document.querySelector("#meal-details .aspect-video"),
  nutritionContainer: document.getElementById("nutrition-facts-container"),

  // Log Meal modal
  logMealModal: document.getElementById("log-meal-modal"),
  logMealModalBackdrop: document.getElementById("log-meal-modal-backdrop"),
  logMealModalImg: document.getElementById("log-meal-modal-img"),
  logMealModalName: document.getElementById("log-meal-modal-name"),
  logMealServingsValue: document.getElementById("log-meal-servings-value"),
  logMealServingsMinusBtn: document.getElementById("log-meal-servings-minus"),
  logMealServingsPlusBtn: document.getElementById("log-meal-servings-plus"),
  logMealCancelBtn: document.getElementById("log-meal-cancel-btn"),
  logMealConfirmBtn: document.getElementById("log-meal-confirm-btn"),
  logMealPreviewCalories: document.getElementById("log-meal-preview-calories"),
  logMealPreviewProtein: document.getElementById("log-meal-preview-protein"),
  logMealPreviewCarbs: document.getElementById("log-meal-preview-carbs"),
  logMealPreviewFat: document.getElementById("log-meal-preview-fat"),

  // Food log
  foodlogSection: document.getElementById("foodlog-section"),
  insightsSection: document.getElementById("insights-section"),
  mealComparisonResults: document.getElementById("meal-comparison-results"),
  mealCompareClearBtn: document.getElementById("meal-compare-clear-btn"),
  plannerForm: document.getElementById("planner-form"),
  plannerIngredient: document.getElementById("planner-ingredient"),
  plannerGoal: document.getElementById("planner-goal"),
  plannerResults: document.getElementById("planner-results"),
  insightMetrics: document.getElementById("insight-metrics"),
  habitInsights: document.getElementById("habit-insights"),
  foodlogDate: document.getElementById("foodlog-date"),
  loggedItemsList: document.getElementById("logged-items-list"),
  clearFoodlogBtn: document.getElementById("clear-foodlog"),
  quickLogBtns: Array.from(document.querySelectorAll(".quick-log-btn")),
  foodlogCaloriesValue: document.getElementById("foodlog-calories-value"),
  foodlogCaloriesBar: document.getElementById("foodlog-calories-bar"),
  foodlogProteinValue: document.getElementById("foodlog-protein-value"),
  foodlogProteinBar: document.getElementById("foodlog-protein-bar"),
  foodlogCarbsValue: document.getElementById("foodlog-carbs-value"),
  foodlogCarbsBar: document.getElementById("foodlog-carbs-bar"),
  foodlogFatValue: document.getElementById("foodlog-fat-value"),
  foodlogFatBar: document.getElementById("foodlog-fat-bar"),
  weeklyChart: document.getElementById("weekly-chart"),
  weeklyAvgCalories: document.getElementById("weekly-avg-calories"),
  weeklyTotalItems: document.getElementById("weekly-total-items"),
  weeklyDaysOnGoal: document.getElementById("weekly-days-on-goal"),
};

const PAGE_SECTIONS = {
  meals: [els.searchFiltersSection, els.categoriesSection, els.recipesSection],
  mealDetail: [els.mealDetails],
  foodlog: [els.foodlogSection],
  insights: [els.insightsSection],
};

const HEADER_COPY = {
  meals: {
    title: "Meals & Recipes",
    subtitle: "Discover delicious and nutritious recipes tailored for you",
  },
  foodlog: {
    title: "Food Log",
    subtitle: "Track and monitor your daily nutrition intake",
  },
  insights: { title: "Insights & Planner", subtitle: "Understand your habits and plan your next nourishing meal" },
};

/* -------------------------------------------------------------------- */
/*  Loading overlay                                                     */
/* -------------------------------------------------------------------- */

/**
 * Displays the full-screen loading overlay.
 */
function showLoadingOverlay() {
  // Inline style wins over the `.loading { display: none }` rule in style.css.
  els.loadingOverlay.style.display = "flex";
}

/**
 * Hides the full-screen loading overlay smoothly with a fade-out effect.
 */
function hideLoadingOverlay() {
  els.loadingOverlay.style.opacity = "0";
  setTimeout(() => {
    els.loadingOverlay.style.display = "none";
  }, 300);
}

/* -------------------------------------------------------------------- */
/*  Navigation                                                          */
/* -------------------------------------------------------------------- */

/**
 * Toggles visibility of page sections to show only the requested section.
 * @param {string} sectionKey - The key of the section to display.
 */
function showSection(sectionKey) {
  Object.values(PAGE_SECTIONS)
    .flat()
    .forEach((section) => {
      if (section) section.style.display = "none";
    });
  (PAGE_SECTIONS[sectionKey] || []).forEach((section) => {
    if (section) section.style.display = "";
  });
}

/**
 * Updates the styling of the sidebar navigation links to reflect the active page.
 * @param {string} page - The current active page identifier.
 */
function setActiveNavLink(page) {
  const order = ["meals", "insights", "foodlog"];
  const activeIndex = order.indexOf(page);
  els.navLinks.forEach((link, i) => {
    if (i === activeIndex) {
      link.classList.add("bg-emerald-50", "text-emerald-700");
      link.classList.remove("text-gray-600");
      link.querySelector("span")?.classList.add("font-semibold");
    } else {
      link.classList.remove("bg-emerald-50", "text-emerald-700");
      link.classList.add("text-gray-600");
      link.querySelector("span")?.classList.remove("font-semibold");
    }
  });
}

/**
 * Navigates the app to a specific top-level page, resetting views and rendering necessary data.
 * @param {string} page - The target page identifier.
 */
function navigateTo(page) {
  state.setPage(page);
  state.setMealsView("list");
  setActiveNavLink(page);
  showSection(page === "meals" ? "meals" : page);

  const copy = HEADER_COPY[page];
  if (copy) {
    els.headerTitle.textContent = copy.title;
    if (els.headerSubtitle) els.headerSubtitle.textContent = copy.subtitle;
  }

  if (page === "foodlog") {
    renderFoodLogPage();
  }
  if (page === "insights") renderInsightsPage();

  closeSidebar();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Opens the mobile sidebar menu.
 */
function openSidebar() {
  els.sidebar.classList.add("open");
  els.sidebarOverlay.classList.add("active");
}

/**
 * Closes the mobile sidebar menu.
 */
function closeSidebar() {
  els.sidebar.classList.remove("open");
  els.sidebarOverlay.classList.remove("active");
}

/* -------------------------------------------------------------------- */
/*  Meals: load + render                                                */
/* -------------------------------------------------------------------- */

/**
 * Fetches the list of meal categories from the API and renders them.
 */
async function loadCategories() {
  ui.renderSkeletonCategories(els.categoriesGrid);
  try {
    const categories = await api.getCategories();
    state.setCategories(categories);
    if (categories.length === 0) {
      ui.renderEmptyState(els.categoriesGrid, {
        title: "No categories available",
        icon: "fa-layer-group",
      });
      return;
    }
    ui.renderCategories(categories, els.categoriesGrid);
  } catch (err) {
    ui.renderErrorState(els.categoriesGrid, err.message, {
      onRetry: loadCategories,
    });
  }
}

/**
 * Fetches the list of cuisines/areas from the API and renders them as filter pills.
 */
async function loadCuisines() {
  if (!els.cuisinePillsRow) return;
  ui.renderSkeletonPills(els.cuisinePillsRow);
  try {
    cuisineAreas = await api.getAreas();
    ui.renderCuisinePills(cuisineAreas, els.cuisinePillsRow, state.state.selectedArea, cuisinePillsExpanded);
  } catch (err) {
    // Non-critical: fall back to just "All Cuisines" rather than blocking the page.
    console.warn("Couldn't load cuisine list:", err.message);
    cuisineAreas = [];
    ui.renderCuisinePills(cuisineAreas, els.cuisinePillsRow, null, cuisinePillsExpanded);
  }
  updateCuisineMoreButton();
}

/* -------------------------------------------------------------------- */
/*  Cuisine pills: show eight, then expand or remove the extra items      */
/* -------------------------------------------------------------------- */

let cuisinePillsExpanded = false;
let cuisineAreas = [];

function updateCuisineMoreButton() {
  const btn = els.cuisineSeeMoreBtn;
  if (!btn) return;
  btn.style.display = cuisineAreas.length > 8 ? "inline-flex" : "none";
  btn.classList.toggle("expanded", cuisinePillsExpanded);
  btn.setAttribute("aria-expanded", String(cuisinePillsExpanded));
  const label = btn.querySelector("span");
  if (label) label.textContent = cuisinePillsExpanded ? "Show less" : "Show more";
}

/**
 * Toggles the expanded/collapsed state of the cuisine pills row and updates the UI button.
 */
function toggleCuisinePillsExpanded() {
  cuisinePillsExpanded = !cuisinePillsExpanded;
  if (!cuisinePillsExpanded && state.state.selectedArea && !cuisineAreas.slice(0, 8).includes(state.state.selectedArea)) {
    state.clearFilters();
    loadInitialRecipes();
  }
  ui.renderCuisinePills(cuisineAreas, els.cuisinePillsRow, state.state.selectedArea, cuisinePillsExpanded);
  updateCuisineMoreButton();
}

/**
 * Loads an initial blanket broad search of recipes to populate the main grid on load.
 */
async function loadInitialRecipes() {
  ui.renderSkeletonCards(els.recipesGrid);
  try {
    // TheMealDB has no "list everything" endpoint, so we seed the grid
    // with a broad search (empty query returns a large result set).
    const meals = await api.searchMeals("");
    state.setRecipes(meals);
    renderRecipes(meals);
  } catch (err) {
    ui.renderErrorState(els.recipesGrid, err.message, {
      onRetry: loadInitialRecipes,
    });
    els.recipesCount.textContent = "";
  }
}

let recipesView = "grid"; // "grid" | "list"

/**
 * Renders the provided list of meals based on the currently active view mode (grid or list).
 * @param {Array} meals - The array of meal objects to render.
 */
function renderRecipes(meals) {
  if (meals.length === 0) {
    ui.renderEmptyState(els.recipesGrid, {
      title: "No recipes found",
      subtitle: "Try searching for something else",
    });
  } else if (recipesView === "list") {
    ui.renderRecipeListItems(meals, els.recipesGrid);
  } else {
    ui.renderRecipeCards(meals, els.recipesGrid);
  }
  ui.updateRecipesCount(els.recipesCount, meals.length);
  syncMealCompareButtons();
}

/**
 * Executes a free-text search for meals via the API and updates the UI grid.
 * @param {string} term - The search term to look up.
 */
async function runSearch(term) {
  state.setSearchTerm(term);
  state.clearFilters();
  state.setSearchTerm(term);
  clearAllCuisineHighlights();

  ui.renderSkeletonCards(els.recipesGrid);
  try {
    const meals = await api.searchMeals(term);
    state.setRecipes(meals);
    renderRecipes(meals);
  } catch (err) {
    ui.renderErrorState(els.recipesGrid, err.message, {
      onRetry: () => runSearch(term),
    });
  }
}

/**
 * Filters the recipes grid by a selected category.
 * @param {string} category - The category string to filter by.
 */
async function filterByCategory(category) {
  state.setSelectedCategory(category);
  state.setSearchTerm("");
  els.searchInput.value = "";
  clearAllCuisineHighlights();

  ui.renderSkeletonCards(els.recipesGrid);
  try {
    const meals = await api.filterByCategory(category);
    state.setRecipes(meals);
    renderRecipes(meals);
  } catch (err) {
    ui.renderErrorState(els.recipesGrid, err.message, {
      onRetry: () => filterByCategory(category),
    });
  }
}

/**
 * Filters the recipes grid by a selected geographical area/cuisine.
 * @param {string} area - The area string to filter by.
 */
async function filterByArea(area) {
  state.setSelectedArea(area);
  state.setSearchTerm("");
  els.searchInput.value = "";
  highlightActiveCuisinePill(area);

  ui.renderSkeletonCards(els.recipesGrid);
  try {
    const meals = await api.filterByArea(area);
    state.setRecipes(meals);
    renderRecipes(meals);
  } catch (err) {
    ui.renderErrorState(els.recipesGrid, err.message, {
      onRetry: () => filterByArea(area),
    });
  }
}

/** Marks exactly one cuisine pill active (pass null/undefined for "All Cuisines"). */
function highlightActiveCuisinePill(area) {
  if (!els.cuisinePillsRow) return;
  els.cuisinePillsRow.querySelectorAll(".cuisine-pill").forEach((pill) => {
    pill.classList.toggle(
      "active",
      (pill.dataset.area || null) === (area || null),
    );
  });
}

/** Clears every cuisine pill's active state (used during free-text search, where no cuisine is "selected"). */
function clearAllCuisineHighlights() {
  if (!els.cuisinePillsRow) return;
  els.cuisinePillsRow
    .querySelectorAll(".cuisine-pill")
    .forEach((pill) => pill.classList.remove("active"));
}

/* -------------------------------------------------------------------- */
/*  Meal detail                                                         */
/* -------------------------------------------------------------------- */

let nutritionRequestToken = 0;

/**
 * Loads and renders the Nutrition Facts panel for a meal. Uses an
 * incrementing token so that if the user backs out and opens a
 * different recipe before this resolves, the stale response is
 * discarded instead of overwriting the panel for the wrong meal.
 */
async function loadNutritionFacts(meal) {
  const token = ++nutritionRequestToken;

  const cached = nutritionApi.getCachedNutrition(meal.idMeal);
  if (cached) {
    ui.renderNutritionFacts(els.nutritionContainer, cached);
    updateHeroNutritionSummary(cached);
    return;
  }

  ui.renderNutritionLoading(els.nutritionContainer);
  try {
    const nutrition = await nutritionApi.analyzeNutrition(meal);
    if (token !== nutritionRequestToken) return; // superseded by a newer request
    ui.renderNutritionFacts(els.nutritionContainer, nutrition);
    updateHeroNutritionSummary(nutrition);
  } catch (err) {
    if (token !== nutritionRequestToken) return;
    ui.renderNutritionErrorState(els.nutritionContainer, err.message, () =>
      loadNutritionFacts(meal),
    );
    // Nothing else will resolve for this meal - stop the hero spinner and
    // fall back to "Servings vary" / "Calories: N/A" instead of spinning forever.
    updateHeroNutritionSummary(null);
  }
}

/** Fills in the hero row's "Servings" and "Calories" once nutrition data has loaded. */
function updateHeroNutritionSummary(nutrition) {
  if (els.heroCalories) {
    els.heroCalories.textContent = nutrition?.caloriesPerServing
      ? `${Math.round(nutrition.caloriesPerServing)} cal`
      : "Calories: N/A";
  }
  if (els.heroServings) {
    els.heroServings.textContent = nutrition?.servings
      ? `${nutrition.servings} servings`
      : "Servings vary";
  }
}

/**
 * Fetches detailed information for a specific meal and transitions the view to the meal detail section.
 * @param {string|number} mealId - The unique ID of the meal to look up.
 */
async function openMealDetail(mealId) {
  state.setMealsView("detail");
  showSection("mealDetail");
  window.scrollTo({ top: 0, behavior: "smooth" });

  ui.renderMealDetailSkeleton({
    heroImg: els.heroImg,
    heroTitle: els.heroTitle,
    heroBadges: els.heroBadges,
    heroServings: els.heroServings,
    heroCalories: els.heroCalories,
    ingredientsList: els.ingredientsList,
    ingredientsCount: els.ingredientsCount,
    instructionsList: els.instructionsList,
  });

  try {
    const meal = await api.lookupMeal(mealId);
    if (!meal) {
      els.heroTitle.textContent = "Recipe not found";
      return;
    }
    state.setCurrentMeal(meal);
    ui.renderMealDetail(
      meal,
      {
        heroImg: els.heroImg,
        heroTitle: els.heroTitle,
        heroBadges: els.heroBadges,
        heroServings: els.heroServings,
        heroCalories: els.heroCalories,
        ingredientsList: els.ingredientsList,
        ingredientsCount: els.ingredientsCount,
        instructionsList: els.instructionsList,
        videoContainer: els.videoContainer,
        logMealBtn: els.logMealBtn,
      },
      { favorited: state.isFavorite(meal.idMeal) },
    );

    // Fire-and-forget: ingredients/instructions are already on screen,
    // nutrition loads independently so it doesn't block the rest of the page.
    loadNutritionFacts(meal);
  } catch (err) {
    els.heroTitle.textContent = "Couldn't load this recipe";
    if (window.Swal) {
      Swal.fire({
        icon: "error",
        title: "Couldn't load recipe",
        text: err.message,
      });
    }
  }
}

/**
 * Switches the UI view back from the meal details screen to the main recipe list screen.
 */
function backToMealsList() {
  state.setMealsView("list");
  showSection("meals");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Adds the currently viewed meal to the food log with the specified number of servings.
 * @param {string|number} mealId - The ID of the meal being logged.
 * @param {number} servings - The number of servings consumed (defaults to 1).
 */
function logCurrentMeal(mealId, servings = 1) {
  const meal = state.state.currentMeal;
  if (!meal || String(meal.idMeal) !== String(mealId)) return;

  // Reuse whatever nutrition data is already cached for this meal (from
  // the detail page's automatic lookup) so the Food Log's daily totals
  // have real numbers. If nutrition hasn't loaded/failed, the entry is
  // still logged - it just contributes 0 to today's totals.
  const nutrition = nutritionApi.getCachedNutrition(meal.idMeal);

  state.addFoodLogEntry({
    id: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb,
    servings,
    calories: (nutrition?.caloriesPerServing ?? 0) * servings,
    protein: (nutrition?.protein ?? 0) * servings,
    carbs: (nutrition?.carbs ?? 0) * servings,
    fat: (nutrition?.fat ?? 0) * servings,
  });

  if (window.Swal) {
    Swal.fire({
      icon: "success",
      title: "Meal logged!",
      text: `${meal.strMeal} (${servings} serving${servings === 1 ? "" : "s"}) was added to today's food log.`,
      timer: 1800,
      showConfirmButton: false,
    });
  }
}

/* -------------------------------------------------------------------- */
/*  Log Meal modal                                                      */
/* -------------------------------------------------------------------- */

let pendingLogServings = 1;
let logModalRequestToken = 0;

/**
 * Helper to consolidate and return DOM element references related to the "Log Meal" modal.
 * @returns {Object} Collection of DOM elements for the log meal modal.
 */
const logMealModalRefs = () => ({
  img: els.logMealModalImg,
  nameEl: els.logMealModalName,
  caloriesEl: els.logMealPreviewCalories,
  proteinEl: els.logMealPreviewProtein,
  carbsEl: els.logMealPreviewCarbs,
  fatEl: els.logMealPreviewFat,
});

/**
 * Opens the "Log Meal" confirmation modal and loads preliminary meal info and nutrition stats.
 */
function openLogMealModal() {
  const meal = state.state.currentMeal;
  if (!meal) return;

  pendingLogServings = 1;
  ui.updateServingsValue(els.logMealServingsValue, pendingLogServings);
  els.logMealModal.style.display = "flex";
  els.logMealCancelBtn?.focus();

  const cached = nutritionApi.getCachedNutrition(meal.idMeal);
  if (cached) {
    ui.renderLogMealModal(logMealModalRefs(), meal, cached);
    return;
  }

  // Not cached yet (e.g. modal opened before the detail page's background
  // fetch finished) - fill in name/image now, show the preview cells as
  // loading, then fetch for real instead of leaving them blank.
  ui.renderLogMealModal(logMealModalRefs(), meal, null);
  ui.renderLogMealModalLoading(logMealModalRefs());

  const token = ++logModalRequestToken;
  nutritionApi
    .analyzeNutrition(meal)
    .then((nutrition) => {
      if (token !== logModalRequestToken) return; // modal closed/reopened for a different meal
      ui.renderLogMealModal(logMealModalRefs(), meal, nutrition);
    })
    .catch(() => {
      if (token !== logModalRequestToken) return;
      ui.renderLogMealModal(logMealModalRefs(), meal, null);
    });
}

/**
 * Closes the "Log Meal" modal and restores focus to the initiating button.
 */
function closeLogMealModal() {
  if (els.logMealModal) els.logMealModal.style.display = "none";
  els.logMealBtn?.focus();
}

/**
 * Evaluates whether the "Log Meal" modal is actively open in the UI.
 * @returns {boolean} True if the modal is currently displayed.
 */
function isLogMealModalOpen() {
  return els.logMealModal && els.logMealModal.style.display !== "none";
}

/**
 * Runs the actual log + the existing loading/success animation on the
 * page's "Log This Meal" button - unchanged from before, just now
 * triggered after the modal confirms instead of on the first click.
 */
function confirmLogMeal() {
  if (els.logMealConfirmBtn.disabled) return;
  els.logMealConfirmBtn.disabled = true;

  const servings = pendingLogServings;
  const mealId = els.logMealBtn.dataset.mealId;
  closeLogMealModal();

  els.logMealBtn.disabled = true;
  ui.setLogButtonState(els.logMealBtn, "loading");

  setTimeout(() => {
    logCurrentMeal(mealId, servings);
    ui.setLogButtonState(els.logMealBtn, "success");

    setTimeout(() => {
      ui.setLogButtonState(els.logMealBtn, "idle");
      els.logMealBtn.disabled = false;
      els.logMealConfirmBtn.disabled = false;
    }, 1500);
  }, 500);
}

/* -------------------------------------------------------------------- */
/*  Food log page                                                       */
/* -------------------------------------------------------------------- */

/**
 * Renders the full Food Log page, calculating totals and drawing weekly progress charts.
 */
function renderFoodLogPage() {
  els.foodlogDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  ui.renderFoodLog(state.state.foodLog, els.loggedItemsList, {
    onRemove: (loggedAt) => {
      state.removeFoodLogEntry(loggedAt);
      renderFoodLogPage();
    },
  });

  const heading = document.querySelector("#foodlog-today-section h4");
  if (heading)
    heading.textContent = `Logged Items (${state.state.foodLog.length})`;

  if (els.clearFoodlogBtn) {
    els.clearFoodlogBtn.style.display =
      state.state.foodLog.length > 0 ? "" : "none";
  }

  ui.updateFoodLogProgress(
    {
      caloriesValueEl: els.foodlogCaloriesValue,
      caloriesBarEl: els.foodlogCaloriesBar,
      proteinValueEl: els.foodlogProteinValue,
      proteinBarEl: els.foodlogProteinBar,
      carbsValueEl: els.foodlogCarbsValue,
      carbsBarEl: els.foodlogCarbsBar,
      fatValueEl: els.foodlogFatValue,
      fatBarEl: els.foodlogFatBar,
    },
    state.getTodayTotals(),
  );

  if (els.weeklyChart) {
    const weekOverview = state.getWeekOverview();
    ui.renderWeeklyDayStrip(weekOverview.days, els.weeklyChart);
    ui.updateWeeklySummaryCards(
      {
        avgEl: els.weeklyAvgCalories,
        totalItemsEl: els.weeklyTotalItems,
        daysOnGoalEl: els.weeklyDaysOnGoal,
      },
      weekOverview,
    );
  }
}

function renderInsightsPage() {
  const entries = state.state.foodLog;
  const totals = state.getTodayTotals();
  const week = state.getWeekOverview();
  const weekEntries = entries.filter((entry) => Date.now() - new Date(entry.loggedAt).getTime() < 7 * 86400000);
  if (els.insightMetrics) els.insightMetrics.innerHTML = [
    ["Today", `${Math.round(totals.calories)} kcal`, "fa-fire"],
    ["Protein", `${Math.round(totals.protein)} g`, "fa-dumbbell"],
    ["This week", `${week.totalItems} meals`, "fa-calendar-week"],
  ].map(([label, value, icon]) => `<div class="insight-metric"><i class="fa-solid ${icon}"></i><span>${label}</span><strong>${value}</strong></div>`).join("");
  const weeklyMacros = document.getElementById("weekly-macro-summary");
  if (weeklyMacros) weeklyMacros.innerHTML = [["Calories", `${week.weeklyAverage} kcal/day`, "calories"], ["Protein", `${Math.round(weekEntries.reduce((sum, item) => sum + (Number(item.protein) || 0), 0))} g`, "protein"], ["Carbs", `${Math.round(weekEntries.reduce((sum, item) => sum + (Number(item.carbs) || 0), 0))} g`, "carbs"], ["Fat", `${Math.round(weekEntries.reduce((sum, item) => sum + (Number(item.fat) || 0), 0))} g`, "fat"]].map(([label, value, key]) => `<div class="macro-summary-item macro-${key}"><span>${label}</span><strong>${value}</strong></div>`).join("");
  if (!els.habitInsights) return;
  const recent = entries.filter((entry) => Date.now() - new Date(entry.loggedAt).getTime() < 7 * 86400000);
  if (!recent.length) {
    els.habitInsights.innerHTML = `<div class="habit-note"><i class="fa-solid fa-circle-info"></i><p>Log a few meals to see your personal patterns here. Your entries stay in this browser.</p></div>`;
    return;
  }
  const average = (key) => recent.reduce((sum, item) => sum + (Number(item[key]) || 0), 0) / recent.length;
  const protein = average("protein");
  const sugar = average("sugar");
  const mealsPerDay = recent.length / Math.max(1, new Set(recent.map((entry) => new Date(entry.loggedAt).toDateString())).size);
  const notes = [
    protein > 0 ? [protein < 15 ? "Protein could use a boost" : "Protein is showing up", protein < 15 ? "Try adding beans, eggs, yogurt, fish, or tofu to a meal." : "Your logged meals are averaging a solid protein contribution.", protein < 15 ? "fa-arrow-trend-up" : "fa-check"] : ["Keep logging protein", "Add meals with nutrition details to spot protein patterns.", "fa-dumbbell"],
    sugar > 20 ? ["Check added-sugar portions", "Your logged foods average over 20g sugar. Compare labels and serving sizes.", "fa-cube"] : ["Build a steady meal rhythm", `${mealsPerDay.toFixed(1)} logged meals per active day. Regular meals can make planning easier.`, "fa-clock"],
  ];
  els.habitInsights.innerHTML = notes.map(([title, body, icon]) => `<div class="habit-note"><i class="fa-solid ${icon}"></i><div><h4>${title}</h4><p>${body}</p></div></div>`).join("");
}

let mealComparisonSelection = [];
let mealComparisonToken = 0;

async function renderMealComparison() {
  const container = els.mealComparisonResults;
  if (!container) return;
  const token = ++mealComparisonToken;
  if (mealComparisonSelection.length < 2) {
    container.innerHTML = `<p class="text-sm text-gray-400">${mealComparisonSelection.length ? "Choose one more recipe to compare." : "Select two recipes to see their nutrition side by side."}</p>`;
    return;
  }
  container.innerHTML = `<p class="text-sm text-gray-500"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Calculating estimated nutrition…</p>`;
  const results = await Promise.all(mealComparisonSelection.map(async (meal) => {
    try {
      const detailed = meal.strIngredient1 ? meal : await api.lookupMeal(meal.idMeal);
      const nutrition = nutritionApi.getCachedNutrition(detailed.idMeal) || await nutritionApi.analyzeNutrition(detailed);
      return { meal: detailed, nutrition };
    } catch { return { meal, nutrition: null }; }
  }));
  if (token !== mealComparisonToken) return;
  const rows = [["Calories", "caloriesPerServing", "kcal"], ["Protein", "protein", "g"], ["Carbohydrates", "carbs", "g"], ["Fat", "fat", "g"], ["Fiber", "fiber", "g"], ["Sugar", "sugar", "g"]];
  container.innerHTML = `<div class="meal-comparison-grid">${results.map(({ meal, nutrition }) => `<article class="meal-comparison-card"><img src="${ui.escapeHtml(meal.strMealThumb)}" alt=""><h4>${ui.escapeHtml(meal.strMeal)}</h4><p>Estimated nutrition per serving</p>${nutrition ? rows.map(([label,key,unit]) => `<div class="comparison-row"><span>${label}</span><strong>${Math.round(Number(nutrition[key]) || 0)} ${unit}</strong></div>`).join("") : `<p class="nutrition-unavailable">Nutrition estimate unavailable for this recipe.</p>`}</article>`).join("")}</div>`;
}

function toggleMealComparison(mealId) {
  const existing = mealComparisonSelection.findIndex((meal) => String(meal.idMeal) === String(mealId));
  if (existing >= 0) mealComparisonSelection.splice(existing, 1);
  else {
    const meal = state.state.recipes.find((item) => String(item.idMeal) === String(mealId));
    mealComparisonSelection.push(meal || { idMeal: mealId });
    if (mealComparisonSelection.length > 2) mealComparisonSelection.shift();
  }
  syncMealCompareButtons();
  renderMealComparison();
}

function syncMealCompareButtons() {
  document.querySelectorAll(".compare-meal-btn").forEach((button) => {
    const selected = mealComparisonSelection.some((meal) => String(meal.idMeal) === button.dataset.mealId);
    button.classList.toggle("selected", selected);
    button.innerHTML = `<i class="fa-solid ${selected ? "fa-check" : "fa-code-compare"} mr-1"></i>${selected ? "Selected" : "Compare meal"}`;
  });
}

/**
 * Prompts the user with a confirmation dialog before clearing out all logged meals completely.
 */
async function clearFoodLog() {
  if (window.Swal) {
    const result = await Swal.fire({
      icon: "warning",
      title: "Clear all logged meals?",
      text: "This can't be undone.",
      showCancelButton: true,
      confirmButtonText: "Clear all",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;
  }
  state.clearFoodLog();
  renderFoodLogPage();
}

/* -------------------------------------------------------------------- */
/*  Event wiring                                                        */
/* -------------------------------------------------------------------- */

/**
 * Creates and returns a debounced version of the provided function.
 * @param {Function} fn - The function to debounce.
 * @param {number} delay - The delay in milliseconds.
 * @returns {Function} Debounced function wrapper.
 */
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Binds all application-level DOM event listeners (clicks, inputs, keydowns, window resizes).
 */
function setupEventListeners() {
  // Sidebar
  els.headerMenuBtn?.addEventListener("click", openSidebar);
  els.sidebarCloseBtn?.addEventListener("click", closeSidebar);
  els.sidebarOverlay?.addEventListener("click", closeSidebar);

  // Sidebar order matches the nav items in index.html.
  const pageOrder = ["meals", "insights", "foodlog"];
  els.navLinks.forEach((link, i) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(pageOrder[i]);
    });
  });

  // Search (debounced)
  els.searchInput?.addEventListener(
    "input",
    debounce((e) => {
      const term = e.target.value.trim();
      if (term.length === 0) {
        loadInitialRecipes();
        state.clearFilters();
        highlightActiveCuisinePill(null);
        return;
      }
      runSearch(term);
    }, 400),
  );

  // Cuisine pills ("All Cuisines", American, British, Egyptian, ...).
  // Delegated because the pill row is populated asynchronously by loadCuisines().
  els.cuisinePillsRow?.addEventListener("click", (e) => {
    const pill = e.target.closest(".cuisine-pill");
    if (!pill) return;
    const area = pill.dataset.area;
    if (!area) {
      state.clearFilters();
      els.searchInput.value = "";
      loadInitialRecipes();
      highlightActiveCuisinePill(null);
    } else {
      filterByArea(area);
    }
  });

  // "See more" / "See less" toggle for the collapsed cuisine pills row.
  els.cuisineSeeMoreBtn?.addEventListener("click", toggleCuisinePillsExpanded);


  // Category grid (event delegation - cards are re-rendered on every load)
  els.categoriesGrid?.addEventListener("click", (e) => {
    const card = e.target.closest(".category-card");
    if (!card) return;
    filterByCategory(card.dataset.category);
  });

  // Recipe grid (event delegation)
  els.recipesGrid?.addEventListener("click", (e) => {
    const compareButton = e.target.closest(".compare-meal-btn");
    if (compareButton) {
      e.preventDefault();
      e.stopPropagation();
      toggleMealComparison(compareButton.dataset.mealId);
      return;
    }
    const card = e.target.closest(".recipe-card");
    if (!card) return;
    openMealDetail(card.dataset.mealId);
  });
  els.mealCompareClearBtn?.addEventListener("click", () => {
    mealComparisonSelection = [];
    syncMealCompareButtons();
    renderMealComparison();
  });

  // Meal detail
  els.backToMealsBtn?.addEventListener("click", backToMealsList);
  els.logMealBtn?.addEventListener("click", openLogMealModal);

  // Log Meal modal
  els.logMealCancelBtn?.addEventListener("click", closeLogMealModal);
  els.logMealModalBackdrop?.addEventListener("click", closeLogMealModal);
  els.logMealConfirmBtn?.addEventListener("click", confirmLogMeal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isLogMealModalOpen()) closeLogMealModal();
  });
  els.logMealServingsMinusBtn?.addEventListener("click", () => {
    pendingLogServings = Math.max(1, pendingLogServings - 1);
    ui.updateServingsValue(els.logMealServingsValue, pendingLogServings);
  });
  els.logMealServingsPlusBtn?.addEventListener("click", () => {
    pendingLogServings = Math.min(20, pendingLogServings + 1);
    ui.updateServingsValue(els.logMealServingsValue, pendingLogServings);
  });

  // View toggle (grid/list) - re-renders the currently loaded recipes
  // in the matching layout, not just a class swap on the same cards.
  els.gridViewBtn?.addEventListener("click", () => {
    if (recipesView === "grid") return;
    recipesView = "grid";
    els.recipesGrid.classList.remove("grid-cols-1", "grid-cols-2");
    els.recipesGrid.classList.add("grid-cols-4");
    els.gridViewBtn.classList.add("bg-white", "shadow-sm");
    els.listViewBtn?.classList.remove("bg-white", "shadow-sm");
    renderRecipes(state.state.recipes);
  });
  els.listViewBtn?.addEventListener("click", () => {
    if (recipesView === "list") return;
    recipesView = "list";
    els.recipesGrid.classList.remove("grid-cols-4", "grid-cols-1");
    els.recipesGrid.classList.add("grid-cols-2");
    els.listViewBtn.classList.add("bg-white", "shadow-sm");
    els.gridViewBtn?.classList.remove("bg-white", "shadow-sm");
    renderRecipes(state.state.recipes);
  });

  els.plannerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ingredient = els.plannerIngredient.value.trim();
    if (!ingredient) return;
    els.plannerResults.innerHTML = `<p class="text-sm text-gray-500"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Finding recipes…</p>`;
    try {
      const meals = await api.filterByIngredient(ingredient);
      const goal = els.plannerGoal.value;
      const detailedMeals = await Promise.all(meals.slice(0, 8).map((meal) => api.lookupMeal(meal.idMeal)));
      const score = (meal) => {
        const ingredients = Array.from({ length: 20 }, (_, index) => meal[`strIngredient${index + 1}`] || "").join(" ");
        const text = `${meal.strCategory || ""} ${meal.strTags || ""} ${meal.strMeal || ""} ${ingredients}`.toLowerCase();
        if (goal === "vegetarian") return /vegetarian|vegan|plant/i.test(text) ? 2 : /chicken|beef|pork|fish|lamb/i.test(text) ? -2 : 0;
        if (goal === "protein") return /chicken|beef|fish|egg|bean|lentil|tofu|chickpea/i.test(text) ? 1 : 0;
        if (goal === "lighter") return /salad|vegetable|soup|grilled|fish/i.test(text) ? 1 : 0;
        return 0;
      };
      const ranked = detailedMeals.filter(Boolean).sort((a,b) => score(b) - score(a) || a.strMeal.localeCompare(b.strMeal)).slice(0,4);
      if (!ranked.length) { els.plannerResults.innerHTML = `<p class="text-sm text-gray-500">No recipes found. Try another ingredient.</p>`; return; }
      const escapeText = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
      els.plannerResults.innerHTML = `<div class="planner-recipe-grid">${ranked.map(meal => `<button class="planner-recipe" data-meal-id="${escapeText(meal.idMeal)}"><img src="${escapeText(meal.strMealThumb)}" alt=""><span>${escapeText(meal.strMeal)}</span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>`).join("")}</div>`;
      els.plannerResults.querySelectorAll("[data-meal-id]").forEach(btn => btn.addEventListener("click", () => { navigateTo("meals"); openMealDetail(btn.dataset.mealId); }));
    } catch (err) { els.plannerResults.innerHTML = `<p class="text-sm text-red-600">${err.message}</p>`; }
  });

  // Food log
  els.clearFoodlogBtn?.addEventListener("click", clearFoodLog);
  els.quickLogBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const label = btn.querySelector("p")?.textContent || "";
      if (label.includes("Log a Meal")) navigateTo("meals");
      if (label.includes("Compare Meals")) {
        navigateTo("meals");
        document.querySelector(".meal-compare-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });
}

/* -------------------------------------------------------------------- */
/*  Init                                                                */
/* -------------------------------------------------------------------- */

/**
 * Initializes the application: loads initial baseline data and starts up UI event listeners.
 */
async function init() {
  showLoadingOverlay();
  setupEventListeners();
  setActiveNavLink("meals");
  showSection("meals");

  try {
    await Promise.all([
      loadCategories(),
      loadCuisines(),
      loadInitialRecipes(),
    ]);
  } finally {
    hideLoadingOverlay();
  }
}

document.addEventListener("DOMContentLoaded", init);
