import type { Task, TaskPriority, TaskStatus, TaskProgress } from "./types";

export async function getTasks(eventId?: string, assignedTo?: string, status?: TaskStatus, overdue?: boolean): Promise<Task[]> {
  let url = `/api/tasks`;
  const params = new URLSearchParams();
  if (eventId) params.append("eventId", eventId);
  if (assignedTo) params.append("assignedTo", assignedTo);
  if (status) params.append("status", status);
  if (overdue !== undefined) params.append("overdue", overdue.toString());
  url += `?${params.toString()}`;

  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to fetch tasks");
  }
  return res.json();
}

export async function createTask(eventId: string, data: {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  dueDate?: string;
}): Promise<Task> {
  const res = await fetch(`/api/events/${eventId}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to create task");
  }
  return res.json();
}

export async function updateTask(eventId: string, taskId: string, data: Partial<{
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  dueDate?: string;
}>): Promise<Task> {
  const res = await fetch(`/api/events/${eventId}/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to update task");
  }
  return res.json();
}

export async function deleteTask(eventId: string, taskId: string): Promise<void> {
  const res = await fetch(`/api/events/${eventId}/tasks/${taskId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to delete task");
  }
}

export async function getProgress(eventId: string): Promise<{ progress: TaskProgress }> {
  const res = await fetch(`/api/events/${eventId}/progress`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Failed to fetch progress");
  }
  return res.json();
}