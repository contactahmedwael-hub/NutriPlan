#!/usr/bin/env python3
"""Clean a balanced USDA FoodData Central SR Legacy nutrition subset.

Usage: python scripts/clean_nutrition.py
The script reads the USDA CSV tables below data/raw/sr_legacy_csv and writes
the app dataset, precomputed chart statistics, and a reproducible report.
"""

from __future__ import annotations

import argparse
import json
import re
import unicodedata
import zipfile
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
NUTRIENTS = {
    1008: ("calories", "kcal"),
    1003: ("protein", "g"),
    1005: ("carbs", "g"),
    1004: ("fat", "g"),
    1079: ("fiber", "g"),
    2000: ("sugar", "g"),
    1093: ("sodium", "mg"),
}
NUMERIC = ["calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium"]
FOOD101_TERMS = [
    "apple pie", "baby back ribs", "baklava", "beef carpaccio", "beef tartare", "beet salad",
    "beignets", "bibimbap", "bread pudding", "breakfast burrito", "bruschetta", "caesar salad",
    "cannoli", "caprese salad", "carrot cake", "ceviche", "cheese plate", "cheesecake", "chicken curry",
    "chicken quesadilla", "chicken wings", "chocolate cake", "chocolate mousse", "churros", "clam chowder",
    "club sandwich", "crab cakes", "creme brulee", "croque madame", "cupcakes", "deviled eggs", "donuts",
    "dumplings", "edamame", "eggs benedict", "escargots", "falafel", "filet mignon", "fish and chips",
    "foie gras", "french fries", "french onion soup", "french toast", "fried calamari", "fried rice",
    "frozen yogurt", "garlic bread", "gnocchi", "greek salad", "grilled cheese", "grilled salmon", "guacamole",
    "gyoza", "hamburger", "hot dog", "hummus", "ice cream", "lasagna", "lobster bisque", "lobster roll",
    "macaroni and cheese", "macarons", "miso soup", "mussels", "nachos", "omelette", "onion rings", "oysters",
    "pad thai", "paella", "pancakes", "panna cotta", "peking duck", "pho", "pizza", "pork chop", "poutine",
    "prime rib", "pulled pork", "ramen", "ravioli", "red velvet cake", "risotto", "samosa", "sashimi",
    "scallops", "seaweed salad", "shrimp and grits", "spaghetti bolognese", "spaghetti carbonara", "spring rolls",
    "steak", "strawberry shortcake", "sushi", "tacos", "takoyaki", "tiramisu", "tuna tartare", "waffles",
]
FOOD101_INGREDIENTS = [
    "apple", "beef", "beet", "bread", "cabbage", "calamari", "carrot", "cheese", "chicken", "chickpea",
    "chocolate", "clam", "cream", "crab", "duck", "egg", "fish", "flour", "garlic", "grape", "hamburger",
    "ice cream", "lamb", "lentil", "lobster", "macaroni", "mushroom", "noodle", "nut", "oyster", "pancake",
    "pasta", "pork", "potato", "rice", "salmon", "sausage", "shrimp", "spinach", "squash", "strawberry",
    "sugar", "tomato", "tuna", "turkey", "yogurt",
]
EGYPTIAN_TERMS = [
    "broad bean", "fava", "ful", "lentil", "chickpea", "rice", "pita", "flatbread", "tahini", "molokhia",
    "okra", "eggplant", "aubergine", "pasta", "macaroni", "wheat", "cumin", "coriander", "sesame",
]


def normalize_name(value: object) -> str:
    text = unicodedata.normalize("NFKC", str(value or "")).replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text).strip().strip(" ,;.")
    return text


def read_table(raw_dir: Path, name: str, usecols: list[str]) -> pd.DataFrame:
    matches = list(raw_dir.rglob(name))
    if matches:
        # Prefer the SR Legacy extraction if more than one USDA dataset is present.
        path = next((candidate for candidate in matches if "sr_legacy" in str(candidate).lower()), matches[0])
        return pd.read_csv(path, usecols=usecols)
    archives = sorted(raw_dir.rglob("*sr_legacy*.zip"))
    for archive in archives:
        with zipfile.ZipFile(archive) as bundle:
            member = next((item for item in bundle.namelist() if item.casefold().endswith(f"/{name}".casefold())), None)
            if member:
                with bundle.open(member) as stream:
                    return pd.read_csv(stream, usecols=usecols)
    raise FileNotFoundError(f"Could not find {name} as a CSV or inside an SR Legacy ZIP under {raw_dir}.")


def correlation_matrix(frame: pd.DataFrame) -> dict:
    numeric = frame[NUMERIC].astype(float)
    corr = numeric.corr(method="pearson").replace([np.inf, -np.inf], np.nan).fillna(0)
    return {"nutrients": NUMERIC, "values": [[round(float(value), 4) for value in row] for row in corr.to_numpy()]}


def make_stats(frame: pd.DataFrame) -> dict:
    bins = [0, 50, 100, 150, 200, 250, 300, 400, 500, 700, 1000]
    counts, edges = np.histogram(frame["calories"].to_numpy(dtype=float), bins=bins)
    hist = [{"range": f"{int(edges[i])}–{int(edges[i + 1])}", "min": int(edges[i]), "max": int(edges[i + 1]), "count": int(counts[i])} for i in range(len(counts))]
    hist.append({"range": "1000+", "min": 1000, "max": None, "count": int((frame["calories"] >= 1000).sum())})
    categories = frame.groupby("category", dropna=False).agg(
        count=("fdcId", "count"), protein=("protein", "mean"), carbs=("carbs", "mean"), fat=("fat", "mean")
    ).reset_index().sort_values("count", ascending=False)
    summary = {key: {"mean": round(float(frame[key].mean()), 3), "median": round(float(frame[key].median()), 3)} for key in NUMERIC}
    scatter = frame[["name", "category", "protein", "calories"]].copy()
    if len(scatter) > 2500:
        scatter = scatter.sample(2500, random_state=19)
    return {
        "source": "USDA FoodData Central SR Legacy",
        "generatedOn": date.today().isoformat(),
        "count": int(len(frame)),
        "countsByCategory": [{"category": str(row.category), "count": int(row.count)} for row in categories.itertuples()],
        "nutrients": summary,
        "correlationMatrix": correlation_matrix(frame),
        "calorieHistogram": hist,
        "categoryMacros": [{"category": str(row.category), "count": int(row.count), "protein": round(float(row.protein), 2), "carbs": round(float(row.carbs), 2), "fat": round(float(row.fat), 2)} for row in categories.itertuples()],
        "proteinCalories": [{"name": str(row.name), "category": str(row.category), "protein": round(float(row.protein), 2), "calories": round(float(row.calories), 2)} for row in scatter.itertuples()],
    }


def select_balanced(frame: pd.DataFrame, max_rows: int) -> pd.DataFrame:
    class_text = [term.casefold() for term in FOOD101_TERMS + FOOD101_INGREDIENTS]
    egypt_text = [term.casefold() for term in EGYPTIAN_TERMS]
    selected = frame.copy()
    descriptions = selected["name"].str.casefold()
    selected["_food101"] = descriptions.map(lambda name: any(term in name for term in class_text))
    selected["_egyptian"] = descriptions.map(lambda name: any(term in name for term in egypt_text))
    selected["_priority"] = selected["_food101"].astype(int) + selected["_egyptian"].astype(int) * 2
    selected = selected.sort_values(["_priority", "category", "name"], ascending=[False, True, True])
    groups = {category: group for category, group in selected.groupby("category", sort=True)}
    category_rows: dict[str, list] = {category: list(group.index) for category, group in groups.items()}
    chosen: list[int] = []
    while len(chosen) < max_rows and any(category_rows.values()):
        for category in category_rows:
            if category_rows[category] and len(chosen) < max_rows:
                chosen.append(category_rows[category].pop(0))
    result = selected.loc[chosen].copy()
    result["coverage"] = result.apply(lambda row: [tag for tag, matched in [("food101-related", row["_food101"]), ("egyptian-staple", row["_egyptian"])] if matched], axis=1)
    return result.drop(columns=["_food101", "_egyptian", "_priority"])


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=ROOT / "data" / "raw")
    parser.add_argument("--max-rows", type=int, default=2500)
    args = parser.parse_args()
    raw_dir = args.raw_dir.resolve()
    output_dir = ROOT / "data"
    docs_dir = ROOT / "docs"
    output_dir.mkdir(parents=True, exist_ok=True)
    docs_dir.mkdir(parents=True, exist_ok=True)

    foods = read_table(raw_dir, "food.csv", ["fdc_id", "description", "food_category_id"])
    raw_nutrients = read_table(raw_dir, "food_nutrient.csv", ["fdc_id", "nutrient_id", "amount"])
    nutrient_meta = read_table(raw_dir, "nutrient.csv", ["id", "name", "unit_name"])
    categories = read_table(raw_dir, "food_category.csv", ["id", "description"])
    units = nutrient_meta.set_index("id")["unit_name"].astype(str).str.upper().to_dict()
    for nutrient_id, (_, expected_unit) in NUTRIENTS.items():
        if units.get(nutrient_id, "").upper() != expected_unit.upper():
            raise ValueError(f"USDA nutrient {nutrient_id} has unexpected unit {units.get(nutrient_id)!r}; expected {expected_unit}.")

    relevant_ids = list(NUTRIENTS)
    selected_nutrients = raw_nutrients[raw_nutrients["nutrient_id"].isin(relevant_ids)].copy()
    wide = selected_nutrients.pivot_table(index="fdc_id", columns="nutrient_id", values="amount", aggfunc="first")
    wide = wide.rename(columns={nutrient_id: field for nutrient_id, (field, _) in NUTRIENTS.items()})
    before = foods.merge(wide, how="left", left_on="fdc_id", right_index=True).merge(categories, how="left", left_on="food_category_id", right_on="id")
    before = before.rename(columns={"description": "name", "description_y": "category"})
    if "category" not in before:
        before = before.rename(columns={"description": "category"})
    # The two source tables both call their text field description; select by the known suffixes.
    if "name" not in before:
        before["name"] = before["description_x"]
    if "category" not in before:
        before["category"] = before.get("description_y", "Uncategorized")
    missing = before[NUMERIC].isna().sum().to_dict()
    raw_rows = len(before)
    normalized = before[["fdc_id", "name", "category", *NUMERIC]].copy()
    normalized["name"] = normalized["name"].map(normalize_name)
    normalized["category"] = normalized["category"].fillna("Uncategorized").map(normalize_name)
    normalized[NUMERIC] = normalized[NUMERIC].apply(pd.to_numeric, errors="coerce")
    normalized = normalized[normalized["name"].str.len() > 0]
    normalized["_key"] = normalized["name"].str.casefold()
    duplicate_count = int(normalized.duplicated("_key").sum())
    normalized = normalized.drop_duplicates("_key", keep="first").drop(columns="_key")
    missing_nutrient = int(normalized[NUMERIC].isna().any(axis=1).sum())
    normalized = normalized.dropna(subset=NUMERIC).copy()
    impossible = (
        (normalized[NUMERIC] < 0).any(axis=1)
        | (normalized[["protein", "carbs", "fat", "fiber", "sugar"]] > 100).any(axis=1)
        | (normalized["sodium"] > 100000)
        | (normalized["calories"] > 1000)
    )
    impossible_count = int(impossible.sum())
    normalized = normalized.loc[~impossible].copy()
    macro_kcal = normalized["protein"] * 4 + normalized["carbs"] * 4 + normalized["fat"] * 9
    energy_delta = (normalized["calories"] - macro_kcal).abs()
    inconsistent = energy_delta > np.maximum(40, macro_kcal.abs() * 0.30)
    inconsistent_count = int(inconsistent.sum())
    normalized = normalized.loc[~inconsistent].copy()

    outlier_limits: dict[str, tuple[float, float]] = {}
    outlier_counts: dict[str, int] = {}
    for nutrient in NUMERIC:
        q1, q3 = normalized[nutrient].quantile([0.25, 0.75])
        spread = q3 - q1
        limits = (float(q1 - 1.5 * spread), float(q3 + 1.5 * spread))
        outlier_limits[nutrient] = limits
        outlier_counts[nutrient] = int(((normalized[nutrient] < limits[0]) | (normalized[nutrient] > limits[1])).sum())
    normalized["outlierFlags"] = normalized.apply(lambda row: [nutrient for nutrient, (low, high) in outlier_limits.items() if row[nutrient] < low or row[nutrient] > high], axis=1)
    clean_rows_before_sample = len(normalized)
    selected = select_balanced(normalized, min(max(args.max_rows, 1000), 3000))
    final = selected.rename(columns={"fdc_id": "fdcId"})[["fdcId", "name", "category", *NUMERIC, "coverage", "outlierFlags"]].sort_values(["category", "name"]).reset_index(drop=True)
    stats = make_stats(final)
    stats["outliers"] = {nutrient: {"lower": round(limits[0], 3), "upper": round(limits[1], 3), "count": outlier_counts[nutrient]} for nutrient, limits in outlier_limits.items()}
    (output_dir / "nutrition_clean.json").write_text(json.dumps(final.to_dict(orient="records"), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (output_dir / "nutrition_stats.json").write_text(json.dumps(stats, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    covered_classes = sum(final["coverage"].map(lambda tags: "food101-related" in tags))
    egyptian_count = sum(final["coverage"].map(lambda tags: "egyptian-staple" in tags))
    category_counts = final["category"].value_counts().sort_values(ascending=False)
    report = [
        "# USDA nutrition data cleaning report", "", f"Generated: {date.today().isoformat()}",
        "Source tables: USDA FoodData Central SR Legacy CSV (`food.csv`, `food_nutrient.csv`, `nutrient.csv`, `food_category.csv`).",
        "All values are already expressed per 100 g in the USDA SR Legacy nutrient table; energy is kcal, macros/fiber/sugar are g, and sodium is mg.",
        "", "## Before cleaning", f"- Food records: {raw_rows:,}", "- Missing values by requested nutrient:",
    ]
    report += [f"  - {nutrient}: {count:,}" for nutrient, count in missing.items()]
    report += ["", "## Cleaning rules and counts", f"- Duplicate normalized food names removed: {duplicate_count:,}.", f"- Rows missing one or more required nutrients removed (no imputation): {missing_nutrient:,}.", f"- Rows with negative or physically implausible per-100 g values removed: {impossible_count:,}.", "- Implausible limits: kcal > 1,000/100 g; any macro, fiber, or sugar > 100 g/100 g; sodium > 100,000 mg/100 g.", f"- Rows with energy/macros discrepancy above max(40 kcal, 30% of macro-derived kcal) removed: {inconsistent_count:,}.", "- Names are Unicode-normalized, whitespace-collapsed, trimmed, and deduplicated case-insensitively. Nutrient units retain USDA's per-100 g basis.", "- Missing nutrients are not imputed: rows missing any of the seven values are dropped because a zero would incorrectly imply absence.", "- IQR outliers are flagged (not removed), using 1.5×IQR per nutrient after validity checks:"]
    report += [f"  - {nutrient}: {outlier_counts[nutrient]:,} outliers (range {limits[0]:.3f} to {limits[1]:.3f})" for nutrient, limits in outlier_limits.items()]
    report += ["", "## After cleaning and selection", f"- Complete, plausible, energy-consistent rows before sample cap: {clean_rows_before_sample:,}.", f"- Cleaned dataset rows: {len(final):,} (target capped at {min(max(args.max_rows, 1000), 3000):,}).", f"- Food-101-related names/ingredients: {covered_classes:,}.", f"- Egyptian-staple name matches: {egyptian_count:,}.", f"- Food categories represented: {len(category_counts):,}.", "- Category counts:"]
    report += [f"  - {category}: {count:,}" for category, count in category_counts.items()]
    report += ["", "Outliers remain in the dataset and are labeled on each row. The source records ingredients and foods, not exhaustive prepared-dish recipes; class/name matches are approximate."]
    (docs_dir / "cleaning-report.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("USDA cleaning report")
    print(f"Before: {raw_rows:,} food rows; complete required nutrient rows {int((~before[NUMERIC].isna().any(axis=1)).sum()):,}.")
    print(f"After cleaning: {clean_rows_before_sample:,} eligible rows. Sample: {len(final):,} rows; {len(category_counts)} categories; {covered_classes:,} Food-101-related; {egyptian_count:,} Egyptian-staple matches.")
    print(f"Saved:  {output_dir / 'nutrition_clean.json'} and {output_dir / 'nutrition_stats.json'}")
    print(f"Report: {docs_dir / 'cleaning-report.md'}")


if __name__ == "__main__":
    main()
