import { afterEach, expect, test, vi } from "vitest";

import { analyzeImageWithClaude, validateClaudeApiKey } from "./claude";

function mockAnswer(body: unknown, status = 200) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

test("reads the items when a thinking block comes first", async () => {
  mockAnswer({
    stop_reason: "end_turn",
    content: [
      { type: "thinking", thinking: "", signature: "sig" },
      { type: "text", text: '{"items":["câble [USB]","mug noir"]}' },
    ],
  });

  expect(await analyzeImageWithClaude("key", "img")).toEqual(["câble [USB]", "mug noir"]);
});

test("asks for a JSON answer that matches a schema", async () => {
  const fetchMock = mockAnswer({
    stop_reason: "end_turn",
    content: [{ type: "text", text: '{"items":[]}' }],
  });

  await analyzeImageWithClaude("key", "img");

  const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
  expect(body.output_config.format.type).toBe("json_schema");
});

test.each(["max_tokens", "refusal"])("reports an answer stopped by %s", async (stop_reason) => {
  mockAnswer({ stop_reason, content: [{ type: "text", text: '{"items":["mu' }] });

  await expect(analyzeImageWithClaude("key", "img")).rejects.toThrow(stop_reason);
});

test("explains a revoked key", async () => {
  mockAnswer({ error: { message: "invalid x-api-key" } }, 401);

  await expect(analyzeImageWithClaude("key", "img")).rejects.toThrow("Clé API Claude invalide");
});

test("shows the API message, not the raw JSON", async () => {
  mockAnswer({ type: "error", error: { message: "Overloaded" } }, 529);

  await expect(analyzeImageWithClaude("key", "img")).rejects.toThrow(
    /^Erreur de l'API Claude : Overloaded$/,
  );
});

test("says Claude is unreachable when the request gets no answer", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

  await expect(analyzeImageWithClaude("key", "img")).rejects.toThrow("Claude est injoignable");
  expect((await validateClaudeApiKey("key")).error).toContain("Claude est injoignable");
});
