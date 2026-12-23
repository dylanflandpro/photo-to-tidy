import type { Item } from "./items";

const TODOIST_API = "/api/todoist/api/v1";

export interface TodoistProject {
  id: string;
  name: string;
  color: string;
  is_inbox_project: boolean;
}

export async function getProjects(apiKey: string): Promise<TodoistProject[]> {
  const response = await fetch(`${TODOIST_API}/projects`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.status}`);
  }

  const data = await response.json();

  // Handle different response formats
  if (Array.isArray(data)) {
    return data;
  }
  if (data.results && Array.isArray(data.results)) {
    return data.results;
  }
  if (data.projects && Array.isArray(data.projects)) {
    return data.projects;
  }

  console.error("Unexpected Todoist response format:", data);
  return [];
}

export async function addTask(apiKey: string, content: string, projectId: string): Promise<void> {
  const response = await fetch(`${TODOIST_API}/tasks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ content, project_id: projectId }),
  });

  if (!response.ok) {
    throw new Error(`Failed to add task: ${response.status}`);
  }
}

export async function addTasks(apiKey: string, items: Item[], projectId: string): Promise<Item[]> {
  const sent: Item[] = [];

  for (const item of items) {
    try {
      await addTask(apiKey, `Ranger: ${item.label}`, projectId);
      sent.push(item);
    } catch {
      // Left out of `sent`, so the caller can offer to send it again
    }
  }

  return sent;
}

export async function validateApiKey(apiKey: string): Promise<boolean> {
  let headers: Headers;
  try {
    headers = new Headers({ Authorization: `Bearer ${apiKey}` });
  } catch {
    // The key holds a character no header can carry ("…" or "•" from a masked key)
    return false;
  }

  const response = await fetch(`${TODOIST_API}/projects`, { headers });
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok) throw new Error(`Todoist unavailable: ${response.status}`);
  return true;
}
