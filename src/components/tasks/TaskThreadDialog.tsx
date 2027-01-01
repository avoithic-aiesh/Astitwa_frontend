"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

import TaskThreadPanel from "@/components/tasks/TaskThreadPanel";
import type { Task } from "@/lib/types";

type Props = {
  task: Task | null;
  onClose: () => void;
};

/** A task's comments, attachments and history in a native <dialog> (admin screens). */
export default function TaskThreadDialog({ task, onClose }: Props) {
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
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(100%-2rem,42rem)] rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      {task && (
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {task.eventTitle ?? "Task"} · {task.assigneeName ?? "Unassigned"}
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
          <TaskThreadPanel taskId={task.id} />
        </div>
      )}
    </dialog>
  );
}
