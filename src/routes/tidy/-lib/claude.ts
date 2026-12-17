const CLAUDE_API = "/api/claude";
const MODEL = "claude-sonnet-5-5";

export async function analyzeImageWithClaude(
  apiKey: string,
  base64Image: string,
): Promise<string[]> {
  const response = await fetch(`${CLAUDE_API}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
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

Réponds UNIQUEMENT avec un tableau JSON en français.
Exemple: ["tasse jaune sale", "mug noir", "emballage de bonbon rouge", "câbles emmêlés"]`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Claude API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text || "";

  // Parse JSON from response
  const jsonMatch = text.match(/\[[\s\S]*?\]/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }

  return [];
}

export async function validateClaudeApiKey(
  apiKey: string,
): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await fetch(`${CLAUDE_API}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 10,
        messages: [{ role: "user", content: "Hi" }],
      }),
    });

    if (response.ok) {
      return { valid: true };
    }

    const data = await response.json();
    return { valid: false, error: data.error?.message || `HTTP ${response.status}` };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : "Erreur réseau" };
  }
}
