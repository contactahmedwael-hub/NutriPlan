import type { Meal } from "./mealdb";

function imageHash(source: CanvasImageSource): number[] {
  const canvas = document.createElement("canvas");
  canvas.width = 9; canvas.height = 8;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable.");
  context.drawImage(source, 0, 0, 9, 8);
  const pixels = context.getImageData(0, 0, 9, 8).data;
  const gray: number[] = [];
  for (let index = 0; index < 72; index += 1) {
    const offset = index * 4;
    gray.push(pixels[offset] * 0.299 + pixels[offset + 1] * 0.587 + pixels[offset + 2] * 0.114);
  }
  const hash: number[] = [];
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    hash.push(gray[y * 9 + x] > gray[y * 9 + x + 1] ? 1 : 0);
  }
  return hash;
}

function loadImage(url: string, crossOrigin = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load meal image."));
    image.src = url;
  });
}

export async function matchMealByPhoto(photo: Blob, meals: Meal[]): Promise<Meal | null> {
  if (!meals.length) return null;
  const photoUrl = URL.createObjectURL(photo);
  try {
    const uploaded = await loadImage(photoUrl);
    const target = imageHash(uploaded);
    const candidates = await Promise.all(meals.filter((meal) => meal.strMealThumb).slice(0, 32).map(async (meal) => {
      try {
        const image = await loadImage(meal.strMealThumb, true);
        const hash = imageHash(image);
        const distance = hash.reduce((sum, bit, index) => sum + (bit === target[index] ? 0 : 1), 0);
        return { meal, distance };
      } catch {
        // Some third-party image hosts block canvas access; the food classifier remains the fallback.
        return null;
      }
    }));
    const closest = candidates.filter((item): item is { meal: Meal; distance: number } => item !== null).sort((a, b) => a.distance - b.distance)[0];
    return closest && closest.distance <= 4 ? closest.meal : null;
  } catch { return null; }
  finally { URL.revokeObjectURL(photoUrl); }
}
