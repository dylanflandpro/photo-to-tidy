import { expect, test } from "vitest";

import { parseItems } from "./ollama";

test.each([
  ["a plain array", '["tasse", "livre"]', ["tasse", "livre"]],
  ["a markdown code block", '```json\n["tasse"]\n```', ["tasse"]],
  ["brackets inside a name", '["câble [USB]", "livre"]', ["câble [USB]", "livre"]],
  ["an array of objects", '[{"objet": "tasse"}, {"objet": "livre"}]', ["tasse", "livre"]],
  ["an array inside an object", '{"objets": ["tasse", "livre"]}', ["tasse", "livre"]],
  ["arrays grouped in an object", '{"bureau": ["tasse"], "sol": ["livre"]}', ["tasse", "livre"]],
  ["a note after the array", '["tasse", "livre"]\n\nNote: [non exhaustif]', ["tasse", "livre"]],
  ["a bullet list", "- tasse\n2. livre", ["tasse", "livre"]],
  ["an empty answer", "", []],
])("parses %s", (_name, answer, expected) => {
  expect(parseItems(answer)).toEqual(expected);
});
