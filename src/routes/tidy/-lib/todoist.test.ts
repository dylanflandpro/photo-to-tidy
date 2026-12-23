import { afterEach, expect, test, vi } from "vitest";

import { createItem } from "./items";
import { addTasks, validateApiKey } from "./todoist";

function mockStatuses(...statuses: number[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({}, { status: statuses.shift() })),
  );
}

afterEach(() => vi.unstubAllGlobals());

test("addTasks returns only the items Todoist accepted", async () => {
  const [mug, book, mugAgain] = ["mug", "livre", "mug"].map(createItem);
  mockStatuses(200, 500, 200);

  expect(await addTasks("key", [mug, book, mugAgain], "inbox")).toEqual([mug, mugAgain]);
});

test("validateApiKey refuses a key no header can carry, but not a lost connection", async () => {
  const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
  vi.stubGlobal("fetch", fetchMock);

  expect(await validateApiKey("••••")).toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
  await expect(validateApiKey("key")).rejects.toThrow("Failed to fetch");
});

test("validateApiKey tells a wrong key from an unreachable Todoist", async () => {
  mockStatuses(200, 401, 500);

  expect(await validateApiKey("key")).toBe(true);
  expect(await validateApiKey("key")).toBe(false);
  await expect(validateApiKey("key")).rejects.toThrow("Todoist unavailable");
});
