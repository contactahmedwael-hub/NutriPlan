export type FoodPrediction = { label: string; score: number };

let classifier: Promise<(image: Blob) => Promise<FoodPrediction[]>> | null = null;

async function loadClassifier() {
  if (!classifier) classifier = (async () => {
    const { pipeline, env } = await import("@huggingface/transformers");
    env.allowLocalModels = false;
    const pipe = await pipeline("image-classification", "onnx-community/swin-finetuned-food101-ONNX", { dtype: "q4" });
    return async (image: Blob) => {
      const url = URL.createObjectURL(image);
      try {
        const results = await pipe(url, { top_k: 3 });
        return results.map((item) => ({ label: item.label, score: item.score }));
      } finally { URL.revokeObjectURL(url); }
    };
  })().catch((error) => { classifier = null; throw error; });
  return classifier;
}

export async function classifyFoodPhoto(image: Blob): Promise<FoodPrediction[]> {
  if (typeof window === "undefined") throw new Error("Photo classification is available in your browser.");
  const predict = await loadClassifier();
  try { return await predict(image); }
  catch (error) { throw new Error(error instanceof Error ? `Food model could not classify this photo: ${error.message}` : "Food model could not classify this photo."); }
}
