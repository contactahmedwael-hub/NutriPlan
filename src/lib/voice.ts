export type VoiceFoodItem = { quantity: number; food: string };

type SpeechResultEvent = Event & { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Recognition = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: SpeechResultEvent) => void) | null; onerror: ((event: Event) => void) | null; onend: (() => void) | null; start(): void; stop(): void };
type RecognitionConstructor = new () => Recognition;

export function getSpeechRecognition(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const browser = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return browser.SpeechRecognition || browser.webkitSpeechRecognition || null;
}

const numberWords: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5 };

export function parseVoiceItems(transcript: string): VoiceFoodItem[] {
  return transcript.split(/\s+(?:and|,|;|\+)\s*/i).map((part) => part.trim()).filter(Boolean).map((part) => {
    const clean = part.replace(/^(?:i\s+)?(?:had|ate|drank)\s+/i, "").trim();
    const match = clean.match(/^(\d+(?:\.\d+)?|a|an|one|two|three|four|five|six|seven|eight|nine|ten|half)\s+(.+)$/i);
    if (!match) return { quantity: 1, food: clean.replace(/^(?:a\s+)?(?:bowl|cup|glass|plate|serving|piece)\s+of\s+/i, "").trim() };
    const raw = match[1].toLowerCase();
    const food = match[2].trim().replace(/^(?:bowl|cup|glass|plate|serving|piece)\s+of\s+/i, "");
    return { quantity: Number(raw) || numberWords[raw] || 1, food };
  }).filter((item) => item.food.length > 0);
}
