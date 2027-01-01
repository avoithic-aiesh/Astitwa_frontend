"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Download, FileText, History, Paperclip, Trash2 } from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";
import { ACCEPTED_FILE_ACCEPT, fileProblem, formatFileSize } from "@/lib/files";
import { formatDateTime } from "@/lib/format";
import { BOARD_COLUMN_LABELS } from "@/lib/myTasks";
import { isOrganizationAdmin } from "@/lib/roles";
import {
  MAX_COMMENT_LENGTH,
  addComment,
  deleteAttachment,
  deleteComment,
  downloadAttachment,
  getTaskThread,
  uploadAttachment,
  type TaskActivityEntry,
  type TaskAttachment,
  type TaskComment,
  type TaskThread,
} from "@/lib/taskThread";
import type { TaskStatus } from "@/lib/types";

const FIELD_LABELS: Record<string, string> = {
  title: "title",
  description: "description",
  priority: "priority",
  dueDate: "due date",
};

function statusLabel(status: string | null | undefined): string {
  return status && status in BOARD_COLUMN_LABELS ? BOARD_COLUMN_LABELS[status as TaskStatus] : "a new status";
}

/** One line of history, e.g. "moved it from To do to In progress". */
function describeActivity(entry: TaskActivityEntry): string {
  const { details } = entry;
  switch (entry.action) {
    case "CREATED":
      return details.assignee ? `created the task and assigned it to ${details.assignee}` : "created the task";
    case "ASSIGNED":
      return details.to ? `assigned it to ${details.to}` : "removed the assignee";
    case "STATUS_CHANGED":
      return `moved it from ${statusLabel(details.from)} to ${statusLabel(details.to)}`;
    case "UPDATED": {
      const fields = (details.fields ?? []).map((field) => FIELD_LABELS[field] ?? field);
      return fields.length > 0 ? `edited the ${fields.join(", ")}` : "edited the task";
    }
    case "REVIEW_APPROVED":
      return "approved the work";
    case "CHANGES_REQUESTED":
      return "requested changes";
    case "ATTACHMENT_ADDED":
      return `attached ${details.name ?? "a file"}`;
    case "ATTACHMENT_REMOVED":
      return `removed ${details.name ?? "a file"}`;
    default:
      return "updated the task";
  }
}

type TimelineItem =
  | { kind: "comment"; at: string; comment: TaskComment }
  | { kind: "activity"; at: string; entry: TaskActivityEntry };

const errorClass = "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700";
const smallButton =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:opacity-60";

/** Comments, attachments and history of one task. */
export default function TaskThreadPanel({ taskId }: { taskId: string }) {
  const { user } = useAuth();
  const viewerIsAdmin = isOrganizationAdmin(user);
  const [thread, setThread] = useState<TaskThread | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const commentId = useId();
  const counterId = useId();
  const fileId = useId();

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setThread(await getTaskThread(taskId));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load the discussion.");
    }
  }, [taskId]);

  useEffect(() => {
    setThread(null);
    void load();
  }, [load]);

  // Runs an action, then reloads so the history shows what just happened.
  async function run(action: () => Promise<unknown>, fallback: string) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : fallback);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleComment(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    if (await run(() => addComment(taskId, text), "Could not post the comment.")) setDraft("");
  }

  function handleCommentKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void handleComment();
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileInput.current?.files?.[0];
    if (!file) {
      setActionError("Choose a file to attach.");
      return;
    }
    const problem = fileProblem(file);
    if (problem) {
      setActionError(problem);
      return;
    }
    if (await run(() => uploadAttachment(taskId, file), "Could not upload the file.") && fileInput.current) {
      fileInput.current.value = "";
    }
  }

  async function handleDownload(attachment: TaskAttachment) {
    setActionError(null);
    try {
      await downloadAttachment(attachment);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not download the file.");
    }
  }

  if (loadError) {
    return (
      <div className="flex flex-col gap-2">
        <p role="alert" className={errorClass}>{loadError}</p>
        <button type="button" onClick={() => void load()} className={`${smallButton} w-fit border-border`}>
          Try again
        </button>
      </div>
    );
  }
  if (!thread) return <p className="text-sm text-muted">Loading discussion…</p>;

  const timeline: TimelineItem[] = [
    ...thread.comments.map((comment) => ({ kind: "comment" as const, at: comment.createdAt, comment })),
    ...thread.activity.map((entry) => ({ kind: "activity" as const, at: entry.createdAt, entry })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  return (
    <div className="flex flex-col gap-6">
      {actionError && <p role="alert" className={errorClass}>{actionError}</p>}

      <section aria-labelledby={`${fileId}-heading`} className="flex flex-col gap-3">
        <h3 id={`${fileId}-heading`} className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Paperclip size={16} aria-hidden="true" />
          Attachments ({thread.attachments.length})
        </h3>
        {thread.attachments.length > 0 && (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {thread.attachments.map((attachment) => {
              const canRemove = viewerIsAdmin || attachment.uploadedBy === user?.id;
              return (
                <li key={attachment.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-2">
                    <FileText size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground" title={attachment.originalName}>
                        {attachment.originalName}
                      </p>
                      <p className="text-xs text-muted">
                        {formatFileSize(attachment.sizeBytes)} · {attachment.uploadedByName ?? "Someone"} ·{" "}
                        {formatDateTime(attachment.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDownload(attachment)}
                      className={`${smallButton} border-border text-foreground hover:border-primary`}
                    >
                      <Download size={14} aria-hidden="true" />
                      Download<span className="sr-only"> {attachment.originalName}</span>
                    </button>
                    {canRemove && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(() => deleteAttachment(taskId, attachment.id), "Could not remove the file.")
                        }
                        className={`${smallButton} border-red-300 text-red-700 hover:bg-red-50`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Remove<span className="sr-only"> {attachment.originalName}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <form onSubmit={handleUpload} className="flex flex-col gap-2 sm:flex-row sm:items-end" noValidate>
          <div className="flex-1">
            <label htmlFor={fileId} className="mb-1 block text-xs font-medium text-muted">
              Attach a file (PDF, PNG, JPEG or WebP, up to 5 MB)
            </label>
            <input
              ref={fileInput}
              id={fileId}
              type="file"
              accept={ACCEPTED_FILE_ACCEPT}
              className="block min-h-11 w-full text-sm text-foreground file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-rose-soft file:px-4 file:text-sm file:font-semibold file:text-primary"
            />
          </div>
          <button type="submit" disabled={busy} className={`${smallButton} border-primary text-primary hover:bg-rose-soft`}>
            <Paperclip size={14} aria-hidden="true" />
            Upload
          </button>
        </form>
      </section>

      <section aria-labelledby={`${commentId}-heading`} className="flex flex-col gap-3">
        <h3 id={`${commentId}-heading`} className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <History size={16} aria-hidden="true" />
          Discussion and history
        </h3>
        {timeline.length === 0 ? (
          <p className="text-sm text-muted">Nothing yet.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {timeline.map((item) =>
              item.kind === "comment" ? (
                <li key={`c-${item.comment.id}`} className="rounded-xl border border-border bg-background p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                      {item.comment.authorName ?? "Former member"}
                      {item.comment.authorRole === "ADMIN" && (
                        <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[11px] font-semibold text-primary">Admin</span>
                      )}
                      <time dateTime={item.comment.createdAt} className="text-xs font-normal text-muted">
                        {formatDateTime(item.comment.createdAt)}
                      </time>
                    </p>
                    {(viewerIsAdmin || item.comment.authorId === user?.id) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(() => deleteComment(taskId, item.comment.id), "Could not delete the comment.")
                        }
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted hover:text-red-700 disabled:opacity-60"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span className="sr-only">Delete comment by {item.comment.authorName ?? "former member"}</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">{item.comment.body}</p>
                </li>
              ) : (
                <li key={`a-${item.entry.id}`} className="px-1 text-xs text-muted">
                  <span className="font-semibold text-foreground">{item.entry.actorName ?? "Someone"}</span>{" "}
                  {describeActivity(item.entry)}
                  {" · "}
                  <time dateTime={item.entry.createdAt}>{formatDateTime(item.entry.createdAt)}</time>
                  {item.entry.details.note && (
                    <span className="mt-1 block whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-amber-900">
                      “{item.entry.details.note}”
                    </span>
                  )}
                </li>
              )
            )}
          </ol>
        )}

        <form onSubmit={handleComment} className="flex flex-col gap-2" noValidate>
          <label htmlFor={commentId} className="text-sm font-medium text-foreground">
            Add a comment
          </label>
          <textarea
            id={commentId}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleCommentKeyDown}
            aria-describedby={counterId}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p id={counterId} className="text-xs text-muted">
              {draft.length}/{MAX_COMMENT_LENGTH} · Ctrl+Enter to send
            </p>
            <button
              type="submit"
              disabled={busy || draft.trim().length === 0}
              className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              Post comment
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
