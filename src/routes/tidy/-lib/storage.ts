const TODOIST_API_KEY = "todoist_api_key";
const CLAUDE_API_KEY = "claude_api_key";

export function getApiKey(): string | null {
  return localStorage.getItem(TODOIST_API_KEY);
}

export function setApiKey(key: string): void {
  localStorage.setItem(TODOIST_API_KEY, key);
}

export function removeApiKey(): void {
  localStorage.removeItem(TODOIST_API_KEY);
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
