import { apiRequest } from "./api";
import type {
  EventTask,
  PlanningSummary,
  Task,
  TaskInput,
  TaskProgress,
  TaskReviewDecision,
  TaskStatus,
  TeamWorkloadItem,
  User,
  WorkloadRow,
} from "./types";

export async function getTasks(
  eventId: string,
  filters?: { status?: TaskStatus; assignedTo?: string; overdue?: boolean }
): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.assignedTo) params.set("assignedTo", filters.assignedTo);
  if (filters?.overdue !== undefined) params.set("overdue", String(filters.overdue));

  const query = params.toString();
  const res = await apiRequest<{ tasks: Task[] }>(
    `/events/${encodeURIComponent(eventId)}/tasks${query ? `?${query}` : ""}`
  );
  return res.tasks ?? [];
}

export async function createTask(
  eventId: string,
  input: TaskInput
): Promise<Task> {
  const res = await apiRequest<{ task: Task }>(
    `/events/${encodeURIComponent(eventId)}/tasks`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return res.task;
}

export async function updateTask(
  eventId: string,
  taskId: string,
  input: Partial<TaskInput>
): Promise<Task> {
  const res = await apiRequest<{ task: Task }>(
    `/events/${encodeURIComponent(eventId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  return res.task;
}

/**
 * Decides on a task the assignee submitted for review. Approving marks it done;
 * requesting changes sends it back to in progress and needs a note.
 */
export async function reviewTask(
  eventId: string,
  taskId: string,
  decision: TaskReviewDecision,
  note?: string
): Promise<Task> {
  const res = await apiRequest<{ task: Task }>(
    `/events/${encodeURIComponent(eventId)}/tasks/${encodeURIComponent(taskId)}/review`,
    { method: "POST", body: JSON.stringify({ decision, note }) }
  );
  return res.task;
}

export async function deleteTask(
  eventId: string,
  taskId: string
): Promise<void> {
  await apiRequest(
    `/events/${encodeURIComponent(eventId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function getProgress(eventId: string): Promise<TaskProgress> {
  const res = await apiRequest<{ progress: TaskProgress }>(
    `/events/${encodeURIComponent(eventId)}/progress`
  );
  return res.progress;
}

export async function getPlanningSummary(
  eventId: string
): Promise<PlanningSummary> {
  const res = await apiRequest<{ summary: PlanningSummary }>(
    `/events/${encodeURIComponent(eventId)}/planning-summary`
  );
  return res.summary;
}

export async function getCrossEventTasks(filters?: {
  eventId?: string;
  assignedTo?: string;
  status?: TaskStatus;
  overdue?: boolean;
}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.eventId) params.set("eventId", filters.eventId);
  if (filters?.assignedTo) params.set("assignedTo", filters.assignedTo);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.overdue !== undefined) params.set("overdue", String(filters.overdue));

  const query = params.toString();
  const res = await apiRequest<{ tasks: Task[] }>(
    `/tasks${query ? `?${query}` : ""}`
  );
  return res.tasks ?? [];
}

export async function getWorkload(): Promise<WorkloadRow[]> {
  const res = await apiRequest<{ workload: WorkloadRow[] }>("/tasks/workload");
  return res.workload ?? [];
}

export async function listAssignableUsers(): Promise<
  { id: string; fullName: string }[]
> {
  const res = await apiRequest<{ users: User[] }>("/users");
  return (res.users ?? [])
    .filter(
      (user) =>
        user.status === "ACTIVE" &&
        (user.role === "ADMIN" || user.role === "EMPLOYEE")
    )
    .map((user) => ({ id: user.id, fullName: user.fullName }));
}

// Names used by the admin dashboard task tracking. They call the same
// endpoints as the functions above, so there is one implementation.

export function getAllTasks(filters?: {
  eventId?: string;
  status?: TaskStatus;
}): Promise<EventTask[]> {
  return getCrossEventTasks(filters);
}

export function getTeamWorkload(): Promise<TeamWorkloadItem[]> {
  return getWorkload();
}

export function createEventTask(eventId: string, input: TaskInput): Promise<EventTask> {
  return createTask(eventId, input);
}

export function updateEventTask(
  eventId: string,
  taskId: string,
  changes: Partial<TaskInput>
): Promise<EventTask> {
  return updateTask(eventId, taskId, changes);
}

export function deleteEventTask(eventId: string, taskId: string): Promise<void> {
  return deleteTask(eventId, taskId);
}
