"use client";

import type { DragEvent } from "react";
import { CalendarDays, MessageSquareWarning } from "lucide-react";

import TaskMoveButtons from "@/components/employee/TaskMoveButtons";
import TaskPriorityBadge from "@/components/tasks/TaskPriorityBadge";
import { formatDate } from "@/lib/format";
import type { Task, TaskStatus } from "@/lib/types";

type Props = {
  task: Task;
  busy: boolean;
  onOpen: (task: Task) => void;
  onMove: (task: Task, to: TaskStatus) => void;
  onDragStart: (task: Task) => void;
  onDragEnd: () => void;
};

/** True when an admin sent the task back and the assignee has not resubmitted yet. */
export function hasChangesRequested(task: Task): boolean {
  return task.status === "IN_PROGRESS" && Boolean(task.reviewNote);
}

export default function TaskCard({ task, busy, onOpen, onMove, onDragStart, onDragEnd }: Props) {
  const draggable = task.status !== "COMPLETED" && !busy;

  function handleDragStart(event: DragEvent<HTMLElement>) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", task.id);
    onDragStart(task);
  }

  return (
    <article
      draggable={draggable}
      onDragStart={draggable ? handleDragStart : undefined}
      onDragEnd={onDragEnd}
      aria-busy={busy}
      className={`flex flex-col gap-3 rounded-xl border bg-surface p-4 shadow-xs transition ${
        draggable ? "cursor-grab active:cursor-grabbing" : ""
      } ${task.isOverdue ? "border-red-200" : "border-border"} ${busy ? "opacity-60" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <TaskPriorityBadge priority={task.priority} />
        {task.isOverdue && (
          <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            Overdue
          </span>
        )}
        {hasChangesRequested(task) && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            <MessageSquareWarning size={12} aria-hidden="true" />
            Changes requested
          </span>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">
          <button
            type="button"
            onClick={() => onOpen(task)}
            className="text-left hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {task.title}
          </button>
        </h3>
        {task.eventTitle && <p className="mt-1 truncate text-xs text-muted">{task.eventTitle}</p>}
      </div>

      {task.dueDate && (
        <p className={`flex items-center gap-1.5 text-xs ${task.isOverdue ? "font-semibold text-red-700" : "text-muted"}`}>
          <CalendarDays size={14} aria-hidden="true" />
          Due {formatDate(task.dueDate)}
        </p>
      )}

      <TaskMoveButtons task={task} busy={busy} onMove={onMove} />
    </article>
  );
}
