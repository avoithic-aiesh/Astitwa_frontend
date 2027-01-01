"use client";

import { ASSIGNEE_MOVES, moveLabel } from "@/lib/myTasks";
import type { Task, TaskStatus } from "@/lib/types";

type Props = {
  task: Task;
  busy: boolean;
  onMove: (task: Task, to: TaskStatus) => void;
  size?: "sm" | "md";
};

/** The moves the assignee can make from the task's current column. */
export default function TaskMoveButtons({ task, busy, onMove, size = "sm" }: Props) {
  const moves = ASSIGNEE_MOVES[task.status];
  if (moves.length === 0) return null;

  // Forward moves (start, submit) are the main action; moving back is secondary.
  const isForward = (to: TaskStatus) =>
    (task.status === "BACKLOG" && to === "IN_PROGRESS") || to === "UNDER_REVIEW";

  return (
    <div className="flex flex-wrap gap-2">
      {moves.map((to) => (
        <button
          key={to}
          type="button"
          disabled={busy}
          onClick={() => onMove(task, to)}
          className={`min-h-11 rounded-lg px-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            size === "sm" ? "text-xs" : "text-sm"
          } ${
            isForward(to)
              ? "bg-primary text-white hover:bg-primary-hover"
              : "border border-border text-foreground hover:border-primary"
          }`}
        >
          {moveLabel(task.status, to)}
          <span className="sr-only">: {task.title}</span>
        </button>
      ))}
    </div>
  );
}
