// Collaboration on one task: comments, attachments and activity history.
// Open to the task's assignee and the admins of its organization.
import { apiDownload, apiRequest } from "./api";
import type { Task, TaskStatus, UserRole } from "./types";

export const MAX_COMMENT_LENGTH = 2000;

export type TaskComment = {
  id: string;
  taskId: string;
  authorId: string | null;
  authorName: string | null;
  authorRole: UserRole | null;
  body: string;
  createdAt: string;
};

export type TaskAttachment = {
  id: string;
  taskId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string | null;
  uploadedByName: string | null;
  createdAt: string;
};

export type TaskActivityAction =
  | "CREATED"
  | "ASSIGNED"
  | "STATUS_CHANGED"
  | "UPDATED"
  | "REVIEW_APPROVED"
  | "CHANGES_REQUESTED"
  | "ATTACHMENT_ADDED"
  | "ATTACHMENT_REMOVED";

export type TaskActivityEntry = {
  id: string;
  taskId: string;
  actorId: string | null;
  actorName: string | null;
  action: TaskActivityAction;
  details: {
    from?: string | null;
    to?: string | null;
    assignee?: string | null;
    status?: TaskStatus;
    fields?: string[];
    note?: string;
    name?: string;
  };
  createdAt: string;
};

export type TaskThread = {
  task: Task;
  comments: TaskComment[];
  attachments: TaskAttachment[];
  activity: TaskActivityEntry[];
};

const taskPath = (taskId: string) => `/tasks/${encodeURIComponent(taskId)}`;

export async function getTaskThread(taskId: string): Promise<TaskThread> {
  return apiRequest(`${taskPath(taskId)}/thread`);
}

export async function addComment(taskId: string, body: string): Promise<TaskComment> {
  const res = await apiRequest<{ comment: TaskComment }>(`${taskPath(taskId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
  return res.comment;
}

export async function deleteComment(taskId: string, commentId: string): Promise<void> {
  await apiRequest(`${taskPath(taskId)}/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
}

/** Sends the file's bytes as the request body; the API checks its real type. */
export async function uploadAttachment(taskId: string, file: File): Promise<TaskAttachment> {
  const res = await apiRequest<{ attachment: TaskAttachment }>(`${taskPath(taskId)}/attachments`, {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
    },
    body: file,
  });
  return res.attachment;
}

export async function downloadAttachment(attachment: TaskAttachment): Promise<void> {
  await apiDownload(
    `${taskPath(attachment.taskId)}/attachments/${encodeURIComponent(attachment.id)}/file`,
    attachment.originalName
  );
}

export async function deleteAttachment(taskId: string, attachmentId: string): Promise<void> {
  await apiRequest(`${taskPath(taskId)}/attachments/${encodeURIComponent(attachmentId)}`, { method: "DELETE" });
}
