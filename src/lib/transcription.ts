const MODEL_ID = "onnx-community/whisper-tiny";

type Transcriber = (audio: Float32Array, options?: { sampling_rate?: number; language?: string; task?: string }) => Promise<{ text?: string }>;

let transcriberPromise: Promise<Transcriber> | null = null;

async function loadTranscriber(onProgress?: (message: string) => void): Promise<Transcriber> {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      onProgress?.("Loading the speech model (first use may take a minute)…");
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const pipe = await pipeline("automatic-speech-recognition", MODEL_ID, {
        dtype: "q4",
        progress_callback: (event: { status?: string; progress?: number; file?: string }) => {
          if (event.status === "progress" && typeof event.progress === "number") {
            onProgress?.(`Downloading speech model: ${Math.round(event.progress)}%`);
          } else if (event.status === "done") onProgress?.("Speech model ready.");
        },
      });
      return pipe as unknown as Transcriber;
    })().catch((error) => {
      transcriberPromise = null;
      throw error;
    });
  }
  return transcriberPromise;
}

function resampleTo16k(audio: AudioBuffer): Float32Array {
  const targetRate = 16_000;
  const length = Math.max(1, Math.floor(audio.duration * targetRate));
  const mono = new Float32Array(length);
  const channels = Array.from({ length: audio.numberOfChannels }, (_, channel) => audio.getChannelData(channel));
  const ratio = audio.sampleRate / targetRate;
  for (let index = 0; index < length; index += 1) {
    const position = index * ratio;
    const left = Math.floor(position);
    const fraction = position - left;
    let sample = 0;
    for (const channel of channels) {
      const first = channel[Math.min(left, channel.length - 1)] || 0;
      const second = channel[Math.min(left + 1, channel.length - 1)] || 0;
      sample += first + (second - first) * fraction;
    }
    mono[index] = sample / channels.length;
  }
  return mono;
}

export async function transcribeRecordedAudio(blob: Blob, onProgress?: (message: string) => void): Promise<string> {
  if (typeof window === "undefined") throw new Error("Voice transcription is available in your browser.");
  if (!blob.size) throw new Error("No audio was recorded. Tap Start recording and try again.");
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) throw new Error("This browser cannot process recorded audio. Try an up-to-date version of Chrome, Edge, or Safari.");

  let context: AudioContext | null = null;
  try {
    context = new AudioContextConstructor();
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    if (decoded.duration < 0.25) throw new Error("The recording was too short. Hold the microphone button and say your meal, then stop.");
    const transcriber = await loadTranscriber(onProgress);
    onProgress?.("Transcribing your recording on this device…");
    const output = await transcriber(resampleTo16k(decoded), { sampling_rate: 16_000, task: "translate" });
    const text = output.text?.trim() || "";
    if (!text) throw new Error("I couldn’t make out any words. Try again a little closer to the microphone.");
    return text;
  } catch (error) {
    if (error instanceof Error && /No audio was recorded|too short|couldn’t make out|cannot process recorded audio/.test(error.message)) throw error;
    throw new Error("Could not transcribe this recording. Check your connection for the first model download, then try again.");
  } finally {
    if (context && context.state !== "closed") await context.close().catch(() => undefined);
  }
}
