"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import TaskCard from "@/components/admin/planning/TaskCard";
import TaskForm from "@/components/admin/planning/TaskForm";
import {
  deleteTask,
  getProgress,
  getTasks,
  listAssignableUsers,
  updateTask,
} from "@/lib/tasks";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Task,
  type TaskProgress,
  type TaskStatus,
} from "@/lib/types";

type AssignableUser = {
  id: string;
  fullName: string;
};

type Props = {
  eventId: string;
  readOnly: boolean;
  onChanged: () => void | Promise<void>;
};

export default function TaskBoard({ eventId, readOnly, onChanged }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [progress, setProgress] = useState<TaskProgress | null>(null);
  const [users, setUsers] = useState<AssignableUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [movingId, setMovingId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const deleteTitleId = useId();

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tasksData, progressData, usersData] = await Promise.all([
        getTasks(eventId),
        getProgress(eventId),
        listAssignableUsers(),
      ]);
      setTasks(tasksData);
      setProgress(progressData);
      setUsers(usersData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load event tasks."
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const refreshTasksAndProgress = useCallback(async () => {
    const [tasksData, progressData] = await Promise.all([
      getTasks(eventId),
      getProgress(eventId),
    ]);
    setTasks(tasksData);
    setProgress(progressData);
    await onChanged();
  }, [eventId, onChanged]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deletingTask) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setDeleteError("");
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        cancelDeleteRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [deletingTask]);

  async function handleMove(task: Task, status: TaskStatus) {
    if (readOnly || movingId || task.status === status) return;
    setActionError("");
    setMovingId(task.id);

    try {
      await updateTask(eventId, task.id, { status });
      await refreshTasksAndProgress();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update task status."
      );
    } finally {
      setMovingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTask || deleting) return;
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteTask(eventId, deletingTask.id);
      setDeletingTask(null);
      await refreshTasksAndProgress();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete task."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState message="Loading tasks..." />;
  }

  if (error || !progress) {
    return (
      <ErrorState
        message={error || "Unable to load event tasks."}
        onRetry={loadBoard}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Tasks
          </h2>
          <p className="text-sm text-muted">
            Track preparation milestones across team members.
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add task</span>
          </button>
        )}
      </div>

      {/* Progress Area */}
      <div className="space-y-2 rounded-2xl border border-border bg-background/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">
              {progress.completed} of {progress.total} tasks completed
            </span>
            {progress.overdue > 0 && (
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                {progress.overdue} overdue
              </span>
            )}
          </div>
          <span className="font-semibold tabular-nums text-foreground">
            {progress.percentComplete}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percentComplete}
          aria-label="Tasks completed"
          className="h-3 w-full overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.min(Math.max(progress.percentComplete, 0), 100)}%` }}
          />
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);
          const count = progress.byStatus[status] ?? columnTasks.length;

          return (
            <section
              key={status}
              aria-label={TASK_STATUS_LABELS[status]}
              className="flex flex-col rounded-2xl border border-border bg-background/60 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <h3 className="text-sm font-bold text-foreground">
                  {TASK_STATUS_LABELS[status]} ({count})
                </h3>
              </div>

              {columnTasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">No tasks</p>
              ) : (
                <ul className="space-y-3">
                  {columnTasks.map((task) => (
                    <li key={task.id}>
                      <TaskCard
                        task={task}
                        readOnly={readOnly}
                        moving={movingId === task.id}
                        onMove={handleMove}
                        onEdit={(selected) => {
                          setEditingTask(selected);
                          setFormOpen(true);
                        }}
                        onDelete={(selected) => setDeletingTask(selected)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <TaskForm
        open={formOpen}
        eventId={eventId}
        task={editingTask}
        users={users}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSaved={refreshTasksAndProgress}
      />

      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setDeletingTask(null);
        }}
        onClose={() => {
          if (deletingTask && !deleting) setDeletingTask(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/50 backdrop:backdrop-blur-xs"
      >
        <div className="space-y-4 p-5 sm:p-6">
          <h2 id={deleteTitleId} className="font-display text-xl font-bold text-foreground">
            Delete this task?
          </h2>
          {deletingTask && (
            <p className="text-sm text-muted">
              &ldquo;{deletingTask.title}&rdquo; will be permanently removed.
              This action cannot be undone.
            </p>
          )}
          {deleteError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {deleteError}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              ref={cancelDeleteRef}
              type="button"
              onClick={() => setDeletingTask(null)}
              disabled={deleting}
              className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="min-h-11 cursor-pointer rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
