import { TASK_PRIORITY_LABELS, type TaskPriority } from "@/lib/types";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-border bg-background text-muted",
  MEDIUM: "border-rose-border bg-rose-soft text-primary",
  HIGH: "border-red-200 bg-red-50 text-red-700",
};

export default function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.MEDIUM
      }`}
    >
      {TASK_PRIORITY_LABELS[priority] ?? priority}
      <span className="sr-only"> priority</span>
    </span>
  );
}
