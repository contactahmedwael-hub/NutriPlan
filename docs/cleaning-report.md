# USDA nutrition data cleaning report

Generated: 2026-12-17
Source tables: USDA FoodData Central SR Legacy CSV (`food.csv`, `food_nutrient.csv`, `nutrient.csv`, `food_category.csv`).
All values are already expressed per 100 g in the USDA SR Legacy nutrient table; energy is kcal, macros/fiber/sugar are g, and sodium is mg.

## Before cleaning
- Food records: 7,793
- Missing values by requested nutrient:
  - calories: 0
  - protein: 0
  - carbs: 0
  - fat: 0
  - fiber: 562
  - sugar: 1,786
  - sodium: 84

## Cleaning rules and counts
- Duplicate normalized food names removed: 0.
- Rows missing one or more required nutrients removed (no imputation): 1,863.
- Rows with negative or physically implausible per-100 g values removed: 0.
- Implausible limits: kcal > 1,000/100 g; any macro, fiber, or sugar > 100 g/100 g; sodium > 100,000 mg/100 g.
- Rows with energy/macros discrepancy above max(40 kcal, 30% of macro-derived kcal) removed: 45.
- Names are Unicode-normalized, whitespace-collapsed, trimmed, and deduplicated case-insensitively. Nutrient units retain USDA's per-100 g basis.
- Missing nutrients are not imputed: rows missing any of the seven values are dropped because a zero would incorrectly imply absence.
- IQR outliers are flagged (not removed), using 1.5×IQR per nutrient after validity checks:
  - calories: 127 outliers (range -249.000 to 663.000)
  - protein: 31 outliers (range -26.075 to 49.325)
  - carbs: 534 outliers (range -41.865 to 69.775)
  - fat: 374 outliers (range -18.050 to 32.590)
  - fiber: 522 outliers (range -3.300 to 5.500)
  - sugar: 748 outliers (range -11.160 to 18.600)
  - sodium: 403 outliers (range -472.000 to 880.000)

## After cleaning and selection
- Complete, plausible, energy-consistent rows before sample cap: 5,885.
- Cleaned dataset rows: 2,500 (target capped at 2,500).
- Food-101-related names/ingredients: 2,028.
- Egyptian-staple name matches: 323.
- Food categories represented: 25.
- Category counts:
  - Baby Foods: 108
  - Breakfast Cereals: 108
  - Baked Products: 108
  - Beef Products: 108
  - Beverages: 108
  - Dairy and Egg Products: 107
  - Cereal Grains and Pasta: 107
  - Fast Foods: 107
  - Fats and Oils: 107
  - Vegetables and Vegetable Products: 107
  - Finfish and Shellfish Products: 107
  - Fruits and Fruit Juices: 107
  - Lamb, Veal, and Game Products: 107
  - Legumes and Legume Products: 107
  - Pork Products: 107
  - Sausages and Luncheon Meats: 107
  - Poultry Products: 107
  - Snacks: 107
  - Sweets: 107
  - Soups, Sauces, and Gravies: 107
  - Restaurant Foods: 98
  - Meals, Entrees, and Side Dishes: 77
  - Nut and Seed Products: 72
  - American Indian/Alaska Native Foods: 71
  - Spices and Herbs: 37

Outliers remain in the dataset and are labeled on each row. The source records ingredients and foods, not exhaustive prepared-dish recipes; class/name matches are approximate.
