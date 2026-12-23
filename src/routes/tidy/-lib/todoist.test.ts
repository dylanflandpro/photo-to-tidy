import { afterEach, expect, test, vi } from "vitest";

import { createItem } from "./items";
import { addTasks, getProjects, validateApiKey } from "./todoist";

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

test("validateApiKey tells a wrong key from an unreachable Todoist", async () => {
  mockStatuses(200, 401, 500);

  expect(await validateApiKey("key")).toBe(true);
  expect(await validateApiKey("key")).toBe(false);
  await expect(validateApiKey("key")).rejects.toThrow("Todoist unavailable");
});

test("getProjects follows the cursor to the last page", async () => {
  const fetchMock = vi
    .fn<(url: string) => Promise<Response>>()
    .mockResolvedValueOnce(Response.json({ results: [{ id: "1" }], next_cursor: "a+b/c=&d" }))
    .mockResolvedValueOnce(Response.json({ results: [{ id: "2" }] }));
  vi.stubGlobal("fetch", fetchMock);

  expect(await getProjects("key")).toEqual([{ id: "1" }, { id: "2" }]);

  const queries = fetchMock.mock.calls.map(([url]) =>
    Object.fromEntries(new URL(url, "http://localhost").searchParams),
  );
  expect(queries).toEqual([{ limit: "200" }, { limit: "200", cursor: "a+b/c=&d" }]);
});

test.each([
  ["an error", Response.json({}, { status: 500 }), "Failed to fetch projects: 500"],
  ["an unknown format", Response.json({}), "Unexpected Todoist response format"],
])("getProjects rejects when a later page is %s", async (_, secondPage, message) => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ results: [{ id: "1" }], next_cursor: "next" }))
      .mockResolvedValueOnce(secondPage),
  );

  await expect(getProjects("key")).rejects.toThrow(message);
});
