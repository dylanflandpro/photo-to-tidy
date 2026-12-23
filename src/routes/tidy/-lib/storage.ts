const TODOIST_API_KEY = "todoist_api_key";
const CLAUDE_API_KEY = "claude_api_key";
const PROVIDER = "vision_provider";

export type Provider = "claude" | "ollama";

export function getProvider(): Provider {
  return localStorage.getItem(PROVIDER) === "ollama" ? "ollama" : "claude";
}

export function saveProvider(provider: Provider): void {
  localStorage.setItem(PROVIDER, provider);
}

export function getApiKey(): string | null {
  return localStorage.getItem(TODOIST_API_KEY);
}

export function setApiKey(key: string): void {
  localStorage.setItem(TODOIST_API_KEY, key);
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

export function getClaudeApiKey(): string | null {
  return localStorage.getItem(CLAUDE_API_KEY);
}

export function setClaudeApiKey(key: string): void {
  localStorage.setItem(CLAUDE_API_KEY, key);
}

export function hasClaudeApiKey(): boolean {
  return !!getClaudeApiKey();
}
