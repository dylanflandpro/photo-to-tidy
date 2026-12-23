const OLLAMA_URL = "/api/ollama";
const MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llava";

interface OllamaResponse {
  response: string;
  done: boolean;
}

export async function analyzeImage(base64Image: string, signal?: AbortSignal): Promise<string[]> {
  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      model: MODEL,
      prompt: `List ALL visible objects in this image. Be specific (include brands if visible). Respond ONLY with a JSON array in French. Example: ["boîte Nike", "tasse", "câbles"]`,
      images: [base64Image],
      stream: false,
      options: {
        temperature: 0,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed: ${response.status}`);
  }

  const data: OllamaResponse = await response.json();
  return parseItems(data.response);
}

export function parseItems(text: string): string[] {
  const cleaned = text.replace(/```(json)?/gi, "");

  // From the most to the least complete reading: names can contain brackets, arrays can be
  // grouped in an object, and a note with brackets can follow the array
  for (const pattern of [/\[[\s\S]*\]/, /\{[\s\S]*\}/, /\[[\s\S]*?\]/]) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    try {
      return normalizeItems(JSON.parse(match[0]));
    } catch {
      // Not JSON: try the next reading
    }
  }

  return extractItemsFromText(text);
}

function normalizeItems(parsed: unknown): string[] {
  if (Array.isArray(parsed)) {
    return parsed.flatMap((item) => {
      if (typeof item === "string") return item;
      if (Array.isArray(item)) return item.filter((i) => typeof i === "string");
      if (typeof item === "object" && item !== null) {
        return Object.values(item).filter((v) => typeof v === "string");
      }
      return [];
    });
  }
  if (typeof parsed === "object" && parsed !== null) {
    const values = Object.values(parsed);
    return values.flatMap((v) => {
      if (typeof v === "string") return v;
      if (Array.isArray(v)) return v.filter((i) => typeof i === "string");
      return [];
    });
  }
  return [];
}

function extractItemsFromText(text: string): string[] {
  const lines = text.split("\n").filter((line) => line.trim());
  const items: string[] = [];

  for (const line of lines) {
    const cleaned = line.replace(/^[-*•\d.)\s]+/, "").trim();
    if (cleaned && cleaned.length > 1 && cleaned.length < 50) {
      items.push(cleaned);
    }
  }

  return items;
}
