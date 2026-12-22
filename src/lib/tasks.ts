import { apiRequest } from "./api";
import type { EventTask, TaskPriority, TaskStatus, TeamWorkloadItem } from "./types";

export async function getAllTasks(filters?: {
  eventId?: string;
  status?: TaskStatus;
}): Promise<EventTask[]> {
  const params = new URLSearchParams();
  if (filters?.eventId) params.set("eventId", filters.eventId);
  if (filters?.status) params.set("status", filters.status);
  const qs = params.toString();
  const body = await apiRequest<{ tasks: EventTask[] }>(
    `/tasks${qs ? `?${qs}` : ""}`
  );
  return body.tasks ?? [];
}

export async function getTeamWorkload(): Promise<TeamWorkloadItem[]> {
  const body = await apiRequest<{ workload: TeamWorkloadItem[] }>(
    "/tasks/workload"
  );
  return body.workload ?? [];
}

export async function createEventTask(
  eventId: string,
  input: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedTo?: string | null;
    dueDate?: string | null;
  }
): Promise<EventTask> {
  const body = await apiRequest<{ task: EventTask }>(
    `/events/${encodeURIComponent(eventId)}/tasks`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return body.task;
}

export async function updateEventTask(
  eventId: string,
  taskId: string,
  changes: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignedTo: string | null;
    dueDate: string | null;
  }>
): Promise<EventTask> {
  const body = await apiRequest<{ task: EventTask }>(
    `/events/${encodeURIComponent(eventId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(changes),
    }
  );
  return body.task;
}

export async function deleteEventTask(
  eventId: string,
  taskId: string
): Promise<void> {
  await apiRequest(
    `/events/${encodeURIComponent(eventId)}/tasks/${encodeURIComponent(taskId)}`,
    { method: "DELETE" }
  );
}
