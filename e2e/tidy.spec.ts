import { expect, test, type Page, type Route } from "@playwright/test";

const PHOTO = "docs/1-capture.png";

test.use({
  storageState: {
    cookies: [],
    origins: [
      {
        origin: "http://localhost:5173",
        localStorage: [
          { name: "claude_api_key", value: "fake-claude-key" },
          { name: "todoist_api_key", value: "fake-todoist-key" },
        ],
      },
    ],
  },
});

/** Same shape as a real Sonnet 5.5 answer: an empty thinking block, then the JSON text. */
function claudeAnswer(...items: string[]) {
  return {
    stop_reason: "end_turn",
    content: [
      { type: "thinking", thinking: "", signature: "sig" },
      { type: "text", text: JSON.stringify({ items }) },
    ],
  };
}

async function mockClaude(page: Page, answer: (route: Route) => Promise<void>) {
  const calls: string[] = [];
  await page.route("**/api/claude/**", async (route) => {
    calls.push(route.request().url());
    await answer(route);
  });
  return calls;
}

/** `failOnce`: contents Todoist refuses the first time. */
async function mockTodoist(page: Page, failOnce: string[] = []) {
  const created: string[] = [];
  await page.route("**/api/todoist/**", async (route) => {
    if (route.request().method() === "GET") {
      // The Inbox is not first: it must be found by its flag, not by its position
      const work = { id: "1", name: "Travail", color: "blue", inbox_project: false };
      const inbox = { id: "2", name: "Inbox", color: "grey", inbox_project: true };
      return route.fulfill({ json: { results: [work, inbox], next_cursor: null } });
    }
    const { content } = route.request().postDataJSON();
    if (failOnce.includes(content)) {
      failOnce.splice(failOnce.indexOf(content), 1);
      return route.fulfill({ status: 500, json: {} });
    }
    created.push(content);
    return route.fulfill({ json: {} });
  });
  return created;
}

async function analyzePhoto(page: Page) {
  await page.goto("/");
  await page.locator('input[type="file"]').last().setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Analyser" }).click();
}

test("from the photo to Todoist, with a retry of the task that failed", async ({ page }) => {
  const claudeCalls = await mockClaude(page, (route) =>
    route.fulfill({ json: claudeAnswer("tasse", "tasse", "livre", "écran") }),
  );
  const created = await mockTodoist(page, ["Ranger: livre"]);

  await analyzePhoto(page);
  await expect(page.getByText("4 / 4 sélectionnés")).toBeVisible();
  expect(claudeCalls).toHaveLength(1);

  // The two "tasse" are separate items: renaming one leaves the other alone
  await page.getByRole("button", { name: "Renommer tasse" }).first().tap();
  await page.getByLabel("Nouveau nom").fill("tasse bleue");
  await page.getByLabel("Nouveau nom").press("Enter");
  // Playwright sees a transparent button as visible, hence the explicit check
  await expect(page.getByRole("button", { name: "Supprimer écran" })).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Supprimer écran" }).tap();
  await page.getByPlaceholder("Ajouter un objet...").fill("câbles");
  await page.getByRole("button", { name: "Ajouter" }).tap();
  await page.getByRole("checkbox", { name: "câbles" }).tap();
  await page.getByRole("button", { name: "Continuer (3)" }).tap();

  await expect(page.getByRole("combobox", { name: "Projet Todoist" })).toContainText("Inbox");
  await page.getByRole("button", { name: "Envoyer (3)" }).tap();
  await expect(page.getByText("2 envoyée(s), 1 en échec")).toBeVisible();

  await page.getByRole("button", { name: "Retour" }).tap();
  await page.getByRole("button", { name: "Continuer (1)" }).tap();
  await page.getByRole("button", { name: "Envoyer (1)" }).tap();
  await expect(page.getByText("3 tâches ajoutées à Todoist")).toBeVisible();
  expect(created).toEqual(["Ranger: tasse bleue", "Ranger: tasse", "Ranger: livre"]);
});

test("the list cannot be left while tasks are being sent", async ({ page }) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await mockClaude(page, (route) => route.fulfill({ json: claudeAnswer("tasse") }));
  const created = await mockTodoist(page);
  await page.route("**/api/todoist/api/v1/tasks", async (route) => {
    await released;
    await route.fallback();
  });

  await analyzePhoto(page);
  await page.getByRole("button", { name: "Continuer (1)" }).tap();
  await page.getByRole("button", { name: "Envoyer (1)" }).tap();
  await expect(page.getByRole("button", { name: "Retour" })).toBeDisabled();
  release();

  await expect(page.getByText("1 tâche ajoutée à Todoist")).toBeVisible();
  expect(created).toEqual(["Ranger: tasse"]);
});

test("going back cancels the analysis", async ({ page }) => {
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await mockClaude(page, async (route) => {
    await answered;
    // The request is already cancelled: the browser drops this answer
    await route.fulfill({ json: claudeAnswer("ancien objet") }).catch(() => {});
  });

  await analyzePhoto(page);
  const cancelled = page.waitForEvent("requestfailed");
  await page.getByRole("button", { name: "Retour" }).tap();
  await cancelled;
  answer();

  await expect(page.getByRole("button", { name: "Prendre une photo" })).toBeVisible();
  await expect(page.getByText("ancien objet")).toBeHidden();
});

test("an unreadable image shows a message and another one can be picked", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"]').last().setInputFiles({
    name: "photo.heic",
    mimeType: "image/heic",
    buffer: Buffer.from("not an image"),
  });

  await expect(page.getByText("Image illisible")).toBeVisible();
  await expect(page.getByRole("button", { name: "Choisir une image" })).toBeEnabled();
});

test("a revoked Claude key can be replaced, or Ollama used instead", async ({ page }) => {
  await mockClaude(page, (route) =>
    route.fulfill({ status: 401, json: { error: { message: "invalid x-api-key" } } }),
  );
  await page.route("**/api/ollama/**", (route) =>
    route.fulfill({ json: { response: '["mug noir"]', done: true } }),
  );

  await analyzePhoto(page);
  await expect(page.getByText("Clé API Claude invalide ou révoquée.")).toBeVisible();

  await page.getByRole("button", { name: "Changer de modèle ou de clé" }).tap();
  await page.getByLabel("Clé API Claude").fill("another-key");
  await page.getByRole("button", { name: "Analyser avec Claude" }).tap();
  await expect(page.getByRole("dialog").getByText("invalide ou révoquée")).toBeVisible();

  await page.getByRole("dialog").getByRole("button", { name: "Ollama (local)" }).tap();
  await expect(page.getByRole("checkbox", { name: "mug noir" })).toBeChecked();
});

test("the photo stays away from Claude once Ollama is chosen", async ({ page }) => {
  // Never answered: the user changes their mind during the analysis
  const claudeCalls = await mockClaude(page, () => new Promise(() => {}));
  await page.route("**/api/ollama/**", (route) =>
    route.fulfill({ json: { response: '["mug noir"]', done: true } }),
  );

  await analyzePhoto(page);
  await expect(page.getByText("Analyse avec Claude Vision...")).toBeVisible();
  await expect.poll(() => claudeCalls.length).toBe(1);
  await page.getByRole("button", { name: "Changer de modèle ou de clé" }).tap();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Choisissez un modèle pour lancer l'analyse.")).toBeVisible();

  await page.getByRole("button", { name: "Changer de modèle ou de clé" }).tap();
  await page.getByRole("dialog").getByRole("button", { name: "Ollama (local)" }).tap();
  await expect(page.getByRole("checkbox", { name: "mug noir" })).toBeVisible();

  await analyzePhoto(page);
  await expect(page.getByRole("checkbox", { name: "mug noir" })).toBeVisible();
  expect(claudeCalls).toHaveLength(1);
});
