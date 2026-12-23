const CLAUDE_API = "https://api.anthropic.com";
const MODEL = "claude-sonnet-5-5";

const ITEMS_SCHEMA = {
  type: "object",
  properties: { items: { type: "array", items: { type: "string" } } },
  required: ["items"],
  additionalProperties: false,
};

const INVALID_KEY = "Clé API Claude invalide ou révoquée.";

async function readApiError(response: Response): Promise<string> {
  if (response.status === 401) return INVALID_KEY;
  const data = await response.json().catch(() => null);
  return `Erreur de l'API Claude : ${data?.error?.message || `HTTP ${response.status}`}`;
}

function buildHeaders(apiKey: string): Headers {
  try {
    return new Headers({
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    });
  } catch {
    // Only the key varies: it holds a character no header can carry ("…" or "•" from a masked key)
    throw new Error(INVALID_KEY);
  }
}

/** For `fetch` and the reading of its body only: elsewhere a TypeError is a bug, not the network. */
function explainNetworkError(err: unknown): never {
  // A lost connection throws a TypeError, a cancelled request an AbortError
  if (err instanceof TypeError) {
    throw new Error("Claude est injoignable. Vérifiez votre connexion et réessayez.");
  }
  throw err;
}

export async function analyzeImageWithClaude(
  apiKey: string,
  base64Image: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const response = await fetch(`${CLAUDE_API}/v1/messages`, {
    method: "POST",
    headers: buildHeaders(apiKey),
    signal,
    body: JSON.stringify({
      model: MODEL,
      // Also covers the model's thinking, which is on by default
      max_tokens: 16000,
      output_config: { format: { type: "json_schema", schema: ITEMS_SCHEMA } },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: base64Image,
              },
            },
            {
              type: "text",
              text: `Analyse cette photo et liste PRÉCISÉMENT chaque objet à ranger ou jeter.

SOIS TRÈS SPÉCIFIQUE :
- Compte les objets (ex: "3 tasses sales" ou liste-les séparément)
- Décris les couleurs si utile (ex: "tasse jaune", "mug noir")
- Identifie les emballages/déchets visibles
- N'invente rien - si tu n'es pas sûr, ne le mets pas

IGNORE : écrans, claviers, souris, ordinateurs, meubles, stickers

Réponds en français.
Exemples d'objets : "tasse jaune sale", "mug noir", "emballage de bonbon rouge", "câbles emmêlés"`,
            },
          ],
        },
      ],
    }),
  }).catch(explainNetworkError);

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  const data = await response.json().catch(explainNetworkError);
  // A refused or truncated answer may not match the schema
  if (data.stop_reason !== "end_turn") {
    throw new Error(`Claude n'a pas terminé l'analyse (${data.stop_reason}).`);
  }

  // Thinking blocks can come before the text block
  const answer = data.content.find((block: { type: string }) => block.type === "text");
  return JSON.parse(answer.text).items;
}

export async function validateClaudeApiKey(
  apiKey: string,
  signal?: AbortSignal,
): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await fetch(`${CLAUDE_API}/v1/messages`, {
      method: "POST",
      headers: buildHeaders(apiKey),
      signal,
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 10,
        messages: [{ role: "user", content: "Hi" }],
      }),
    }).catch(explainNetworkError);

    if (response.ok) {
      return { valid: true };
    }

    return { valid: false, error: await readApiError(response) };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : "Erreur réseau" };
  }
}
