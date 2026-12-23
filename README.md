# Photo to Tidy

Snap a photo of a messy room and a vision model lists the objects that need to be put away.
Review the list, tweak it, and send it to Todoist as tasks in one tap.

<p align="center">
  <img src="docs/flow.gif" alt="Photo → analysis → editable list → Todoist" width="300">
</p>

| 1. Photo | 2. Editable list | 3. Send to Todoist |
| --- | --- | --- |
| ![Capture](docs/1-capture.png) | ![Edit](docs/5-edit.png) | ![Confirm](docs/6-confirm.png) |

> The UI is in French (it was built for my own home).

## How it works

1. **Capture**: take a photo (mobile camera) or pick an image; it is resized to 1024 px in the browser.
2. **Detection**: the image goes to a vision model, which returns a JSON array of objects.
3. **Edit**: select, rename, remove or add items.
4. **Confirm**: pick a Todoist project; each item becomes a task (`Ranger: <item>`). If some tasks fail, only those stay in the list to send again.

## Stack

- React 19 + TypeScript, built with Vite
- TanStack Router (file-based routes)
- Tailwind CSS v4 + shadcn/ui components (Base UI)
- Claude Vision (Anthropic Messages API) or a local Ollama model
- Todoist API v1
- Vitest and Playwright
- oxlint, GitHub Actions CI (typecheck, lint, tests, build)

## Run it locally

Requires Node 22.13+ and pnpm 11.

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. There is no server and no API key in the code:
API keys are typed into the app and stored in the browser's `localStorage`.
The browser calls the Anthropic and Todoist APIs directly. Only Ollama goes through a proxy, `/api/ollama`,
which exists in `pnpm dev` and `pnpm preview` (see `vite.config.ts`).

## Claude Vision or local Ollama

At the analysis step, choose Claude with your Anthropic API key, or **Ollama (local)**. Your choice is remembered, so the next photos start with the same model right away; **Changer de modèle ou de clé** (change model or key) stops it and brings the choice back.

| | Claude Vision | Ollama (local) |
| --- | --- | --- |
| Setup | An [Anthropic API key](https://console.anthropic.com/settings/keys) | [Ollama](https://ollama.com) running on `localhost:11434` with a vision model |
| Privacy | The photo is sent to Anthropic | The photo never leaves your machine |
| Prompt | Asks for each item to tidy or throw away, with counts and colors, ignoring furniture and screens | Asks for every visible object; quality depends on the model |
| Cost / speed | Paid per call | Free; ~20-25 s with `qwen3.5:4b` on my machine |

Ollama uses `llava` by default. To use another vision model, copy `.env.example` to `.env.local`:

```bash
ollama pull qwen3.5:4b
echo "VITE_OLLAMA_MODEL=qwen3.5:4b" > .env.local
```

You can also skip detection entirely with **Saisie manuelle** (manual entry).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server, with the Ollama proxy |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | oxlint |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Full journey on a phone screen (Playwright), with fake API answers. First run: `pnpm exec playwright install chromium` |
| `pnpm build` | Typecheck + production build |

## Credits

Demo photo: [“Messy translator desk with mini neko”](https://commons.wikimedia.org/wiki/File:Messy_translator_desk_with_mini_neko.jpg), public domain, via Wikimedia Commons.
The item list comes from a real run with Ollama. The Todoist responses are stubbed, in the confirmation screenshot and at the end of the GIF.

## License

[MIT](LICENSE) © Dylan Flandrin
