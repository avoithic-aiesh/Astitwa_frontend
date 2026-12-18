"use client";

import { useId } from "react";
import { CalendarDays, User } from "lucide-react";
import { formatDate } from "@/lib/format";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/types";

type Props = {
  task: Task;
  readOnly: boolean;
  moving: boolean;
  onMove: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-border bg-background text-muted",
  MEDIUM: "border-rose-border bg-rose-soft text-primary",
  HIGH: "border-red-200 bg-red-50 text-red-700",
};

export default function TaskCard({
  task,
  readOnly,
  moving,
  onMove,
  onEdit,
  onDelete,
}: Props) {
  const selectId = useId();

  return (
    <article className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.MEDIUM
          }`}
        >
          {TASK_PRIORITY_LABELS[task.priority] ?? task.priority}
        </span>

        {task.isOverdue && (
          <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            Overdue
          </span>
        )}
      </div>

      <h4 className="font-display text-base font-bold leading-snug text-foreground">
        {task.title}
      </h4>

      <div className="space-y-1.5 text-xs text-muted">
        <p className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
          <span>{task.assigneeName || "Unassigned"}</span>
        </p>

        {task.dueDate && (
          <p className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
            <span>Due {formatDate(task.dueDate)}</span>
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={selectId}
          className="mb-1 block text-xs font-medium text-muted"
        >
          Move to
        </label>
        <select
          id={selectId}
          value={task.status}
          disabled={readOnly || moving}
          onChange={(e) => onMove(task, e.target.value as TaskStatus)}
          className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {TASK_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-surface px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Delete
          </button>
        </div>
      )}
    </article>
  );
}
