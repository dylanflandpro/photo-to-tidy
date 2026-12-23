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
  try {
    // Nettoyer les backticks markdown
    const cleaned = text
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    // Chercher un tableau JSON
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      const parsed = JSON.parse(arrayMatch[0]);
      return normalizeItems(parsed);
    }

    // Chercher un objet JSON
    const objectMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      const parsed = JSON.parse(objectMatch[0]);
      return normalizeItems(parsed);
    }

    return extractItemsFromText(text);
  } catch {
    return extractItemsFromText(text);
  }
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
