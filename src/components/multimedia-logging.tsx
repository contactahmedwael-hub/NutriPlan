"use client";

import { useEffect, useRef, useState } from "react";
import { analyzeMeal, searchMeals, type Meal, type Nutrition } from "../lib/mealdb";
import { classifyFoodPhoto, type FoodPrediction } from "../lib/vision";
import { getSpeechRecognition, parseVoiceItems, type VoiceFoodItem } from "../lib/voice";
import { datasetFoodMatch, searchNutritionFoods } from "../lib/dataset";

export function ConsentDialog({ onAccept, onCancel }: { onAccept: () => void; onCancel: () => void }) {
  return <div className="np-media-backdrop"><section className="np-media-dialog" role="dialog" aria-modal="true" aria-labelledby="np-consent-title"><h2 id="np-consent-title">Before you continue</h2><p>Photos are analyzed on this device and are never uploaded or stored. Voice recognition in Chrome sends audio to Google’s speech service. NutriPlan provides general information, not medical advice.</p><div className="np-media-actions"><button onClick={onCancel}>Not now</button><button className="np-primary-button" onClick={onAccept}>I understand</button></div></section></div>;
}

type FoodLogDraft = { meal: Meal; nutrition: Nutrition | null; servings: number; name?: string };
type RecipeMatch = { meal: Meal; nutrition: Nutrition | null; source: "themealdb" | "usda" };
export function PhotoLogModal({ onClose, onLog }: { onClose: () => void; onLog: (draft: FoodLogDraft) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [file, setFile] = useState<Blob | null>(null);
  const [predictions, setPredictions] = useState<FoodPrediction[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RecipeMatch[]>([]);
  const [selected, setSelected] = useState<RecipeMatch | null>(null);
  const [nutrition, setNutrition] = useState<Nutrition | null>(null);
  const [servings, setServings] = useState(1);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [cameraAvailable, setCameraAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    if (!navigator.mediaDevices?.getUserMedia) { setCameraAvailable(false); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }).then((stream) => {
      if (!active) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream; setCameraAvailable(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
    }).catch(() => { if (active) { setCameraAvailable(false); setError("Camera access is unavailable or was denied. You can choose a photo instead."); } });
    return () => { active = false; streamRef.current?.getTracks().forEach((track) => track.stop()); };
  }, []);

  const classify = async (image: Blob) => {
    setFile(image); setError(""); setPredictions([]); setSelected(null); setNutrition(null); setStatus("Loading the Food-101 model and analyzing your photo…");
    try {
      const output = await classifyFoodPhoto(image); setPredictions(output);
      if (output[0]) setQuery(output[0].label.replace(/_/g, " "));
      setStatus("");
    } catch (e) { setStatus(""); setError(`${(e as Error).message} You can still search for the dish below.`); }
  };

  const findRecipes = async () => {
    if (!query.trim()) return;
    setStatus("Searching recipes…"); setError(""); setSelected(null); setNutrition(null);
    try {
      let found: Meal[] = [];
      try { found = await searchMeals(query.trim()); } catch { /* Use the local USDA dataset if MealDB is unavailable. */ }
      if (found.length) setResults(found.map((meal) => ({ meal, nutrition: null, source: "themealdb" })));
      else {
        const foods = await searchNutritionFoods(query.trim());
        setResults(foods.map((food) => ({ ...datasetFoodMatch(food), source: "usda" })));
        if (!foods.length) setError("No recipe or USDA food match found. Try another name.");
      }
    }
    catch (e) { setError(`${(e as Error).message} Try another dish name.`); }
    finally { setStatus(""); }
  };
  const chooseRecipe = async (match: RecipeMatch) => {
    setSelected(match); setNutrition(match.nutrition); setStatus(match.source === "usda" ? "Using USDA nutrition per 100 g…" : "Estimating nutrition…");
    if (match.source === "usda") { setStatus(""); return; }
    try { setNutrition(await analyzeMeal(match.meal)); }
    catch (e) { setError(`${(e as Error).message} You can still log this meal without an estimate.`); }
    finally { setStatus(""); }
  };
  const takePhoto = () => {
    const video = videoRef.current; if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas"); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0); canvas.toBlob((blob) => { if (blob) void classify(blob); }, "image/jpeg", 0.88);
  };
  const topIsLow = predictions.length > 0 && predictions[0].score < 0.5;

  return <div className="np-media-backdrop"><section className="np-media-dialog np-photo-dialog" role="dialog" aria-modal="true" aria-labelledby="np-photo-title"><button className="np-media-close" onClick={onClose} aria-label="Close">×</button><h2 id="np-photo-title">Log by photo</h2><p>Your photo stays in this browser and is not saved. USDA matches provide nutrition per 100 g.</p>
    {cameraAvailable && <div className="np-camera-preview"><video ref={videoRef} autoPlay playsInline muted /><button className="np-primary-button" onClick={takePhoto}>Capture photo</button></div>}
    {(!cameraAvailable || error) && <label className="np-photo-file">Choose a photo<input type="file" accept="image/*" capture="environment" onChange={(event) => { const image = event.target.files?.[0]; if (image) void classify(image); }} /></label>}
    {file && <img className="np-photo-preview" src={URL.createObjectURL(file)} alt="Selected meal" />}
    {status && <p role="status">{status}</p>}{error && <p className="np-media-error" role="alert">{error}</p>}
    {predictions.length > 0 && <div className="np-predictions"><h3>Food-101 suggestions</h3>{topIsLow && <p>Not sure - pick or search manually.</p>}{predictions.map((item) => <button key={item.label} className="np-prediction" onClick={() => setQuery(item.label.replace(/_/g, " "))}><span>{item.label.replace(/_/g, " ")}</span><span className="np-prediction-track"><i style={{ width: `${item.score * 100}%` }} /></span><b>{Math.round(item.score * 100)}%</b></button>)}</div>}
    <div className="np-media-search"><label>Dish name<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a recipe" /></label><button onClick={() => void findRecipes()}>Find recipes</button></div>
    {results.length > 0 && <label className="np-recipe-select">Choose a recipe or food<select value={selected?.meal.idMeal || ""} onChange={(event) => { const match = results.find((item) => item.meal.idMeal === event.target.value); if (match) void chooseRecipe(match); }}><option value="">Select a match…</option>{results.slice(0, 10).map((match) => <option key={match.meal.idMeal} value={match.meal.idMeal}>{match.meal.strMeal}{match.source === "usda" ? " · USDA per 100 g" : ""}</option>)}</select></label>}
    {selected && <div className="np-confirm-log"><div><strong>{selected.meal.strMeal}</strong><span>{selected.source === "usda" ? "USDA estimate · per 100 g" : "TheMealDB recipe estimate"}</span><span>{nutrition ? `${Math.round(nutrition.caloriesPerServing * servings)} kcal estimate` : "Nutrition estimate unavailable"}</span></div><label>{selected.source === "usda" ? "Portion · 100 g units" : "Portion"}<select value={servings} onChange={(event) => setServings(Number(event.target.value))}><option value="0.5">0.5×{selected.source === "usda" ? " (50 g)" : ""}</option><option value="1">1×{selected.source === "usda" ? " (100 g)" : ""}</option><option value="1.5">1.5×{selected.source === "usda" ? " (150 g)" : ""}</option><option value="2">2×{selected.source === "usda" ? " (200 g)" : ""}</option></select></label><button className="np-primary-button" onClick={() => onLog({ meal: selected.meal, nutrition, servings })}>Add to food log</button></div>}
    <div className="np-media-actions"><button onClick={onClose}>Cancel</button></div></section></div>;
}

export function VoiceLogModal({ onClose, onLog }: { onClose: () => void; onLog: (draft: FoodLogDraft) => void }) {
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [items, setItems] = useState<VoiceFoodItem[]>([]);
  const [matched, setMatched] = useState<{ item: VoiceFoodItem; meal: Meal | null; nutrition: Nutrition | null; source: "themealdb" | "usda" | "none" }[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const recognitionRef = useRef<{ stop(): void } | null>(null);
  const Recognition = getSpeechRecognition();

  const start = () => {
    if (!Recognition) { setError("Voice recognition is not supported here. Try Chrome or Edge."); return; }
    const recognition = new Recognition(); recognition.lang = "en-US"; recognition.continuous = false; recognition.interimResults = true;
    recognition.onresult = (event) => { const text = Array.from(event.results).map((result) => result[0].transcript).join(" "); setTranscript(text); };
    recognition.onerror = () => { setListening(false); setError("Voice recognition failed. Check microphone permission and try again."); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition; setError(""); setListening(true); recognition.start();
  };

  useEffect(() => () => recognitionRef.current?.stop(), []);
  const findItems = async () => {
    const parsed = parseVoiceItems(transcript);
    if (!parsed.length) { setError("Say a food item, such as ‘two eggs and a bowl of rice’. You can also edit the transcript."); return; }
    setItems(parsed); setStatus("Finding recipes and nutrition estimates…"); setError("");
    const rows = await Promise.all(parsed.map(async (item) => {
      try {
        let meals: Meal[] = [];
        try { meals = await searchMeals(item.food); } catch { /* Fall through to the local USDA dataset. */ }
        const meal = meals.find((entry) => entry.strMeal.toLowerCase().includes(item.food.toLowerCase())) || (meals.length === 1 ? meals[0] : null);
        if (meal) {
          const detailed = await (await import("../lib/mealdb")).getMeal(meal.idMeal) || meal;
          try { return { item, meal: detailed, nutrition: await analyzeMeal(detailed), source: "themealdb" as const }; }
          catch { return { item, meal: detailed, nutrition: null, source: "themealdb" as const }; }
        }
        const food = (await searchNutritionFoods(item.food))[0];
        if (!food) return { item, meal: null, nutrition: null, source: "none" as const };
        return { item, ...datasetFoodMatch(food), source: "usda" as const };
      } catch { return { item, meal: null, nutrition: null, source: "none" as const }; }
    }));
    setMatched(rows); setStatus("");
  };
  return <div className="np-media-backdrop"><section className="np-media-dialog" role="dialog" aria-modal="true" aria-labelledby="np-voice-title"><button className="np-media-close" onClick={onClose} aria-label="Close">×</button><h2 id="np-voice-title">Log by voice</h2><p>Voice recognition in Chrome sends audio to Google’s speech service. If no recipe matches, USDA estimates use 100 g portions.</p><button className="np-primary-button" onClick={start} disabled={listening || !Recognition}>{listening ? "Listening…" : "Start speaking"}</button>{!Recognition && <small>Voice input is supported in Chrome and Edge.</small>}<label className="np-voice-transcript">Edit your transcript<textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="For example: I had two eggs and a bowl of rice" /></label><button onClick={() => void findItems()}>Find foods</button>{status && <p role="status">{status}</p>}{error && <p className="np-media-error" role="alert">{error}</p>}{items.length > 0 && <div className="np-voice-results">{matched.map(({ item, meal, nutrition, source }, index) => <div key={`${item.food}-${index}`}><strong>{item.quantity} × {item.food}</strong>{meal ? <><span>Matched: {meal.strMeal}{source === "usda" ? " · USDA, per 100 g" : " · TheMealDB"}</span><span>{nutrition ? `${Math.round(nutrition.caloriesPerServing * item.quantity)} kcal estimate${source === "usda" ? ` · ${item.quantity * 100} g` : ""}` : "Nutrition unavailable"}</span><button className="np-primary-button" onClick={() => onLog({ meal, nutrition, servings: item.quantity, name: item.food })}>Log this item</button></> : <span>No recipe or USDA food match; try editing this food name.</span>}</div>)}</div>}<div className="np-media-actions"><button onClick={onClose}>Done</button></div></section></div>;
}
