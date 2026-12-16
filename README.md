# NutriPlan

NutriPlan is a Next.js food and nutrition planning app. It combines recipe search, meal planning, a personal food log, optional photo and voice input, nutrition insights, and a USDA-backed food dataset.

## Run locally

```powershell
npm install
npm run dev
```

Open the `localhost` URL printed by Next.js. Start only one development server for this project at a time. For a production build on Windows in this workspace, use:

```powershell
npm run typecheck
npm run build
```

The build script selects Webpack to avoid the Turbopack junction permission issue seen in this Windows environment.

## USDA nutrition dataset

The app includes a 2,500-row sample from the USDA FoodData Central **SR Legacy, April 2018** dataset. USDA FoodData Central data are public domain. The raw source archive is kept at `data/raw/FoodData_Central_sr_legacy_food_csv_2018-04.zip`. Download date: 2026-12-17. The extracted app JSON contains per-100 g energy (kcal), protein, carbohydrate, fat, fiber, sugar (g), sodium (mg), and USDA food category.

The cleaning script reads the archive directly and writes `data/nutrition_clean.json`, `data/nutrition_stats.json`, and `docs/cleaning-report.md`:

```powershell
python -m pip install -r requirements.txt
python scripts/clean_nutrition.py
```

Cleaning summary: 7,793 source food records; 1,863 removed for missing requested nutrients (no zero imputation); 45 removed for energy/macronutrient inconsistency; 0 duplicate names and 0 implausible-value rows removed. This leaves 5,885 complete, plausible, consistent records before the balanced 2,500-row sample cap. IQR outliers are labeled, not discarded. The sample covers 25 USDA categories and prioritizes Food-101-related names/ingredients and common Egyptian staple matches. These name matches do not guarantee every Food-101 dish or Egyptian prepared dish is present. See [data source and license notes](docs/DATA_SOURCES.md) and the [cleaning report](docs/cleaning-report.md).

## Dataset backend

The App Router route handlers use the checked-in JSON files; they do not call USDA or require a USDA API key at request time.

- `GET /api/foods?query=rice` searches food names and category labels, returning per-100 g nutrition. Blank and unmatched queries return an empty `foods` array.
- `GET /api/dataset-stats` serves generated category counts, nutrient mean/median, correlations, histogram bins, category macro averages, and scatter-plot points.
- Photo and voice logging first try TheMealDB. If no recipe match is found, they query `/api/foods` and clearly identify USDA values as per-100 g estimates.

```mermaid
flowchart LR
  A[Photo / voice / search] --> B[TheMealDB recipe lookup]
  B -->|No match| C[GET /api/foods]
  C --> D[(nutrition_clean.json)]
  B --> E[Review and log]
  D --> E
  E --> F[Redux + browser localStorage]
  G[(nutrition_stats.json)] --> H[GET /api/dataset-stats]
  H --> I[Food Dataset Insights charts]
  F --> J[Personal protein / weight insight]
```

## Product areas

- **Meals & Recipes:** search and filter TheMealDB recipes, view recipe details, compare two meals, and start photo/voice logging.
- **Insights & Planner:** personal daily estimates, meal planning, calorie/macro/weight charts, dataset charts, optional recommendations, and a print-friendly weekly summary.
- **Food Log:** review logged items, water, daily nutrient totals, and weekly summaries.
- **Project brief:** `/brief` describes the project’s data, architecture, ethics, and limitations.

## Privacy and limitations

Food logs and profile data stay in browser localStorage. Photos and recorded voice are processed in the browser and are not saved. Voice translation uses the multilingual Whisper Tiny model through Transformers.js to convert speech to English; its ONNX model downloads from Hugging Face on first use and is cached by the browser. Photo guesses use Food-101 (101 broad classes), so an uncertain category is never presented as an exact recipe; photos matching currently loaded TheMealDB images can be identified directly. USDA foods are generic per-100 g references, not exact nutrition for every prepared recipe. Always review the recommendation and nutrition facts before logging.
