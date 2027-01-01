// The signed-in staff member's own task board (employees and admins).
import { apiRequest } from "./api";
import type { Task, TaskStatus } from "./types";

/**
 * Moves the assignee may make (mirrors the API). Marking work done is an admin's
 * review decision, so an assignee can only submit it for review.
 */
export const ASSIGNEE_MOVES: Record<TaskStatus, TaskStatus[]> = {
  BACKLOG: ["IN_PROGRESS"],
  IN_PROGRESS: ["BACKLOG", "UNDER_REVIEW"],
  UNDER_REVIEW: ["IN_PROGRESS"],
  COMPLETED: [],
};

/** Board column titles, written from the assignee's point of view. */
export const BOARD_COLUMN_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "To do",
  IN_PROGRESS: "In progress",
  UNDER_REVIEW: "In review",
  COMPLETED: "Done",
};

/** Button text for each move, depending on where the task is coming from. */
export function moveLabel(from: TaskStatus, to: TaskStatus): string {
  if (to === "IN_PROGRESS") {
    if (from === "BACKLOG") return "Start work";
    if (from === "UNDER_REVIEW") return "Withdraw from review";
  }
  if (to === "UNDER_REVIEW") return "Submit for review";
  if (to === "BACKLOG") return "Move back to to do";
  return BOARD_COLUMN_LABELS[to];
}

export function canMove(from: TaskStatus, to: TaskStatus): boolean {
  return ASSIGNEE_MOVES[from].includes(to);
}

export async function listMyTasks(filters: { eventId?: string } = {}): Promise<Task[]> {
  const query = filters.eventId ? `?eventId=${encodeURIComponent(filters.eventId)}` : "";
  const res = await apiRequest<{ tasks: Task[] }>(`/my-tasks${query}`);
  return res.tasks ?? [];
}

export async function moveMyTask(taskId: string, status: TaskStatus): Promise<Task> {
  const res = await apiRequest<{ task: Task }>(
    `/my-tasks/${encodeURIComponent(taskId)}/status`,
    { method: "PATCH", body: JSON.stringify({ status }) }
  );
  return res.task;
}
