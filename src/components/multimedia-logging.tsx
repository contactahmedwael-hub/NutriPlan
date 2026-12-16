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
  const [previewUrl, setPreviewUrl] = useState("");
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
    if (!file) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let active = true;
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      setCameraAvailable(false);
      setError("Live camera preview requires HTTPS and camera permission. You can still take a photo with your device camera.");
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }).then((stream) => {
      if (!active) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream; setCameraAvailable(true);
    }).catch((cause: unknown) => { if (active) { setCameraAvailable(false); setError(cause instanceof Error && cause.name === "NotAllowedError" ? "Camera permission was denied. Allow camera access in your browser settings or take a photo instead." : "Live camera preview is unavailable. You can still take a photo with your device camera."); } });
    return () => { active = false; streamRef.current?.getTracks().forEach((track) => track.stop()); };
  }, []);

  // Render the video only after permission succeeds, then attach its stream.
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!cameraAvailable || !video || !stream) return;
    video.srcObject = stream;
    void video.play().catch(() => setError("The camera opened, but the preview could not start. Use the photo picker instead."));
  }, [cameraAvailable]);

  const classify = async (image: Blob) => {
    setFile(image); setError(""); setPredictions([]); setSelected(null); setNutrition(null); setStatus("Loading the Food-101 model and analyzing your photo…");
    try {
      const output = await classifyFoodPhoto(image); setPredictions(output);
      if (output[0]) {
        const suggestion = output[0].label.replace(/_/g, " ");
        setQuery(suggestion);
        await findRecipesFor(suggestion);
      } else setStatus("");
    } catch (e) { setStatus(""); setError(`${(e as Error).message} You can still search for the dish below.`); }
  };

  const findRecipes = async () => {
    if (!query.trim()) return;
    await findRecipesFor(query.trim());
  };

  const findRecipesFor = async (term: string) => {
    setStatus("Searching recipes…"); setError(""); setSelected(null); setNutrition(null);
    try {
      let found: Meal[] = [];
      try { found = await searchMeals(term.trim()); } catch { /* Use the local USDA dataset if MealDB is unavailable. */ }
      if (found.length) {
        const matches: RecipeMatch[] = found.map((meal) => ({ meal, nutrition: null, source: "themealdb" as const }));
        try { matches.push(...(await searchNutritionFoods(term.trim())).map((food) => ({ ...datasetFoodMatch(food), source: "usda" as const }))); } catch { /* Keep recipe suggestions available. */ }
        setResults(matches);
        await chooseRecipe(matches[0]);
      } else {
        const foods = await searchNutritionFoods(term.trim());
        const matches = foods.map((food) => ({ ...datasetFoodMatch(food), source: "usda" as const }));
        setResults(matches);
        if (matches[0]) await chooseRecipe(matches[0]);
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
    catch (e) {
      try {
        const foods = await searchNutritionFoods(match.meal.strMeal);
        const fallback = foods[0] ? { ...datasetFoodMatch(foods[0]), source: "usda" as const } : null;
        if (fallback) {
          setResults((current) => [fallback, ...current.filter((item) => item.meal.idMeal !== fallback.meal.idMeal)]);
          setSelected(fallback); setNutrition(fallback.nutrition);
          setError("The recipe estimator was unavailable. Showing the closest USDA per-100 g food match.");
        } else setError(`${(e as Error).message} Choose a USDA match to log its nutrition facts.`);
      } catch { setError(`${(e as Error).message} Choose a USDA match to log its nutrition facts.`); }
    }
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
    {(!cameraAvailable || Boolean(error)) && <label className="np-photo-file">Open camera or choose a photo<input type="file" accept="image/*" capture="environment" onChange={(event) => { const image = event.target.files?.[0]; if (image) void classify(image); }} /></label>}
    {previewUrl && <img className="np-photo-preview" src={previewUrl} alt="Selected meal" />}
    {status && <p role="status">{status}</p>}{error && <p className="np-media-error" role="alert">{error}</p>}
    {predictions.length > 0 && <div className="np-predictions"><h3>Food-101 suggestions</h3>{topIsLow && <p>Not sure - pick or search manually.</p>}{predictions.map((item) => <button key={item.label} className="np-prediction" onClick={() => setQuery(item.label.replace(/_/g, " "))}><span>{item.label.replace(/_/g, " ")}</span><span className="np-prediction-track"><i style={{ width: `${item.score * 100}%` }} /></span><b>{Math.round(item.score * 100)}%</b></button>)}</div>}
    <div className="np-media-search"><label>Dish name<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a recipe" /></label><button onClick={() => void findRecipes()}>Find recipes</button></div>
    {results.length > 0 && <label className="np-recipe-select">Recommended food or recipe<select value={selected?.meal.idMeal || ""} onChange={(event) => { const match = results.find((item) => item.meal.idMeal === event.target.value); if (match) void chooseRecipe(match); }}><option value="">Select a match…</option>{results.slice(0, 10).map((match) => <option key={match.meal.idMeal} value={match.meal.idMeal}>{match.meal.strMeal}{match.source === "usda" ? " · USDA per 100 g" : ""}</option>)}</select></label>}
    {selected && <div className="np-confirm-log"><div><strong>{selected.meal.strMeal}</strong><span>{selected.source === "usda" ? "USDA estimate · per 100 g" : "TheMealDB recipe estimate"}</span>{nutrition ? <span>{Math.round(nutrition.caloriesPerServing * servings)} kcal · {Math.round(nutrition.protein * servings)} g protein · {Math.round(nutrition.carbs * servings)} g carbs · {Math.round(nutrition.fat * servings)} g fat{selected.source === "usda" ? ` · ${servings * 100} g` : ""}</span> : <span>Nutrition estimate unavailable — choose a USDA match to log nutrition facts.</span>}</div><label>{selected.source === "usda" ? "Portion · 100 g units" : "Portion"}<select value={servings} onChange={(event) => setServings(Number(event.target.value))}><option value="0.5">0.5×{selected.source === "usda" ? " (50 g)" : ""}</option><option value="1">1×{selected.source === "usda" ? " (100 g)" : ""}</option><option value="1.5">1.5×{selected.source === "usda" ? " (150 g)" : ""}</option><option value="2">2×{selected.source === "usda" ? " (200 g)" : ""}</option></select></label><button className="np-primary-button" disabled={!nutrition} onClick={() => onLog({ meal: selected.meal, nutrition, servings })}>Add to food log</button></div>}
    <div className="np-media-actions"><button onClick={onClose}>Cancel</button></div></section></div>;
}

export function VoiceLogModal({ onClose, onLog }: { onClose: () => void; onLog: (draft: FoodLogDraft) => void }) {
  const [transcript, setTranscript] = useState("");
  const transcriptRef = useRef("");
  const [listening, setListening] = useState(false);
  const [items, setItems] = useState<VoiceFoodItem[]>([]);
  const [matched, setMatched] = useState<{ item: VoiceFoodItem; meal: Meal | null; nutrition: Nutrition | null; source: "themealdb" | "usda" | "none" }[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const recognitionRef = useRef<{ stop(): void; onend: (() => void) | null; onerror: ((event: Event) => void) | null; onresult: ((event: Event & { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null } | null>(null);
  const Recognition = getSpeechRecognition();

  const start = () => {
    if (!Recognition) { setError("Voice recognition is not supported here. Try Chrome or Edge."); return; }
    setTranscript(""); transcriptRef.current = ""; setItems([]); setMatched([]); setError("");
    setStatus("Recording now — say what you ate. Recognition will find food matches when you finish speaking.");
    const recognition = new Recognition(); recognition.lang = "en-US"; recognition.continuous = false; recognition.interimResults = true;
    recognition.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0].transcript).join(" ").trim();
      transcriptRef.current = text; setTranscript(text);
      if (text) setStatus(`Recording: “${text}”`);
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current === recognition) {
        const reason = (event as Event & { error?: string }).error;
        setListening(false);
        setError(reason === "not-allowed" || reason === "service-not-allowed"
          ? "Microphone permission is blocked. Allow microphone access for this site, then tap Start recording again."
          : reason === "network"
            ? "Speech recognition needs an internet connection. Check your connection and tap Start recording again."
            : "I couldn’t hear that clearly. Tap Start recording and try again.");
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null; setListening(false);
        if (transcriptRef.current.trim()) void findItems(transcriptRef.current);
        else setStatus("No speech was detected. Tap Start recording and try again, or type your meal below.");
      }
    };
    recognitionRef.current = recognition; setListening(true);
    try { recognition.start(); } catch { recognitionRef.current = null; setListening(false); setError("Could not start voice recognition. Tap Start speaking and try again."); }
  };

  const stop = () => recognitionRef.current?.stop();
  useEffect(() => () => {
    const activeRecognition = recognitionRef.current;
    recognitionRef.current = null;
    if (activeRecognition) { activeRecognition.onend = null; activeRecognition.onerror = null; activeRecognition.onresult = null; activeRecognition.stop(); }
  }, []);
  async function findItems(spokenText = transcript) {
    const parsed = parseVoiceItems(spokenText);
    if (!parsed.length) { setError("Say a food item, such as ‘two eggs and a bowl of rice’. You can also edit the transcript."); return; }
    setItems(parsed); setStatus("Finding recipes and nutrition estimates…"); setError("");
    const rows = await Promise.all(parsed.map(async (item) => {
      try {
        const foods = await searchNutritionFoods(item.food);
        const normalizedItem = item.food.toLocaleLowerCase();
        const bestFood = foods.find((food) => food.name.toLocaleLowerCase() === normalizedItem)
          || foods.find((food) => food.name.toLocaleLowerCase().startsWith(normalizedItem))
          || foods[0];
        if (bestFood) return { item, ...datasetFoodMatch(bestFood), source: "usda" as const };
        let meals: Meal[] = [];
        try { meals = await searchMeals(item.food); } catch { /* Fall through to the local USDA dataset. */ }
        const meal = meals.find((entry) => entry.strMeal.toLowerCase().includes(item.food.toLowerCase())) || (meals.length === 1 ? meals[0] : null);
        if (meal) {
          const detailed = await (await import("../lib/mealdb")).getMeal(meal.idMeal) || meal;
          try { return { item, meal: detailed, nutrition: await analyzeMeal(detailed), source: "themealdb" as const }; }
          catch {
            const fallbackFoods = await searchNutritionFoods(item.food);
            return fallbackFoods[0] ? { item, ...datasetFoodMatch(fallbackFoods[0]), source: "usda" as const } : { item, meal: detailed, nutrition: null, source: "themealdb" as const };
          }
        }
        if (!foods.length) return { item, meal: null, nutrition: null, source: "none" as const };
        return { item, ...datasetFoodMatch(foods[0]), source: "usda" as const };
      } catch { return { item, meal: null, nutrition: null, source: "none" as const }; }
    }));
    setMatched(rows); setStatus("");
  }
  return <div className="np-media-backdrop"><section className="np-media-dialog" role="dialog" aria-modal="true" aria-labelledby="np-voice-title"><button className="np-media-close" onClick={onClose} aria-label="Close">×</button><h2 id="np-voice-title">Log by voice</h2><p>Voice recognition in Chrome sends audio to Google’s speech service. Food matches use USDA nutrition per 100 g when available.</p><button className="np-primary-button" onClick={listening ? stop : start} disabled={!Recognition} aria-pressed={listening}>{listening ? "Stop recording" : "Start recording"}</button>{!Recognition && <small>Voice input is unavailable in this browser. You can still type a meal below.</small>}<label className="np-voice-transcript">Your transcript<textarea value={transcript} onChange={(event) => { transcriptRef.current = event.target.value; setTranscript(event.target.value); setItems([]); setMatched([]); }} placeholder="For example: I had two eggs and a bowl of rice" /></label><button onClick={() => void findItems()}>Find foods</button>{status && <p role="status" aria-live="polite">{status}</p>}{error && <p className="np-media-error" role="alert">{error}</p>}{items.length > 0 && <div className="np-voice-results">{matched.map(({ item, meal, nutrition, source }, index) => <div key={`${item.food}-${index}`}><strong>{item.quantity} × {item.food}</strong>{meal ? <><span>Recommended: {meal.strMeal}{source === "usda" ? " · USDA, per 100 g" : " · TheMealDB"}</span><span>{nutrition ? `${Math.round(nutrition.caloriesPerServing * item.quantity)} kcal · ${Math.round(nutrition.protein * item.quantity)} g protein · ${Math.round(nutrition.carbs * item.quantity)} g carbs · ${Math.round(nutrition.fat * item.quantity)} g fat${source === "usda" ? ` · ${item.quantity * 100} g` : ""}` : "Nutrition facts unavailable. Edit the food and try again."}</span><button className="np-primary-button" disabled={!nutrition} onClick={() => onLog({ meal, nutrition, servings: item.quantity, name: item.food })}>Log this item</button></> : <span>No recipe or USDA food match; try editing this food name.</span>}</div>)}</div>}<div className="np-media-actions"><button onClick={onClose}>Done</button></div></section></div>;
}
