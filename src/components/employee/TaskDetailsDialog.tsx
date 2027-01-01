"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

import TaskMoveButtons from "@/components/employee/TaskMoveButtons";
import TaskPriorityBadge from "@/components/tasks/TaskPriorityBadge";
import TaskThreadPanel from "@/components/tasks/TaskThreadPanel";
import { formatDate, formatDateTime } from "@/lib/format";
import { BOARD_COLUMN_LABELS } from "@/lib/myTasks";
import type { Task, TaskStatus } from "@/lib/types";

type Props = {
  task: Task | null;
  busy: boolean;
  onMove: (task: Task, to: TaskStatus) => void;
  onClose: () => void;
};

/** Full details of one task, in a native <dialog> (focus handling and Escape to close). */
export default function TaskDetailsDialog({ task, busy, onMove, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (task && !dialog.open) dialog.showModal();
    if (!task && dialog.open) dialog.close();
  }, [task]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(100%-2rem,42rem)] rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      {task && (
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {BOARD_COLUMN_LABELS[task.status]}
              </p>
              <h2 id={titleId} className="mt-1 font-display text-2xl font-bold text-primary">
                {task.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border hover:border-primary"
            >
              <X size={18} aria-hidden="true" />
              <span className="sr-only">Close</span>
            </button>
          </div>

          {task.status === "IN_PROGRESS" && task.reviewNote && (
            <div role="note" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">Changes requested</p>
              <p className="mt-1 whitespace-pre-wrap">{task.reviewNote}</p>
              {task.reviewedAt && <p className="mt-1 text-xs">{formatDateTime(task.reviewedAt)}</p>}
            </div>
          )}

          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Event</dt>
              <dd className="font-medium">{task.eventTitle ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">Priority</dt>
              <dd className="mt-0.5">
                <TaskPriorityBadge priority={task.priority} />
              </dd>
            </div>
            <div>
              <dt className="text-muted">Due</dt>
              <dd className={`font-medium ${task.isOverdue ? "text-red-700" : ""}`}>
                {task.dueDate ? `${formatDate(task.dueDate)}${task.isOverdue ? " (overdue)" : ""}` : "No due date"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Assigned by</dt>
              <dd className="font-medium">{task.creatorName ?? "An organization admin"}</dd>
            </div>
            {task.completedAt && (
              <div>
                <dt className="text-muted">Completed</dt>
                <dd className="font-medium">{formatDateTime(task.completedAt)}</dd>
              </div>
            )}
          </dl>

          <section aria-label="Description">
            <h3 className="text-sm font-semibold">Description</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
              {task.description?.trim() || "No description was added."}
            </p>
          </section>

          {task.status === "UNDER_REVIEW" && (
            <p className="text-sm text-muted">Waiting for an admin to review your work.</p>
          )}
          {task.status === "COMPLETED" && (
            <p className="text-sm text-emerald-700">Approved and done.</p>
          )}

          <TaskMoveButtons task={task} busy={busy} onMove={onMove} size="md" />

          <div className="border-t border-border pt-5">
            <TaskThreadPanel key={task.status} taskId={task.id} />
          </div>
        </div>
      )}
    </dialog>
  );
}
