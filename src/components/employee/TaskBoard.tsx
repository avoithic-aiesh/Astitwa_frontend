"use client";

import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import { RefreshCw, Search } from "lucide-react";

import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import TaskCard, { hasChangesRequested } from "@/components/employee/TaskCard";
import TaskDetailsDialog from "@/components/employee/TaskDetailsDialog";
import { BOARD_COLUMN_LABELS, canMove, listMyTasks, moveMyTask, moveLabel } from "@/lib/myTasks";
import { TASK_STATUSES, type Task, type TaskStatus } from "@/lib/types";

const COLUMN_HINTS: Record<TaskStatus, string> = {
  BACKLOG: "Assigned to you, not started yet.",
  IN_PROGRESS: "What you are working on now.",
  UNDER_REVIEW: "Submitted. Waiting for an admin to review.",
  COMPLETED: "Approved by an admin.",
};

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

/** The signed-in staff member's kanban board of assigned tasks. */
export default function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [dragged, setDragged] = useState<Task | null>(null);
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null);
  const [eventFilter, setEventFilter] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setTasks(await listMyTasks());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load your tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Event filter options come from the tasks themselves.
  const events = useMemo(() => {
    const byId = new Map<string, string>();
    for (const task of tasks) byId.set(task.eventId, task.eventTitle ?? "Untitled event");
    return [...byId.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter(
      (task) =>
        (!eventFilter || task.eventId === eventFilter) &&
        (!query ||
          task.title.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query))
    );
  }, [tasks, eventFilter, search]);

  const summary = useMemo(
    () => ({
      overdue: tasks.filter((task) => task.isOverdue).length,
      changesRequested: tasks.filter(hasChangesRequested).length,
      inReview: tasks.filter((task) => task.status === "UNDER_REVIEW").length,
    }),
    [tasks]
  );

  const openTask = tasks.find((task) => task.id === openTaskId) ?? null;

  // Moves optimistically, then confirms with the server (or puts the task back).
  async function handleMove(task: Task, to: TaskStatus) {
    if (!canMove(task.status, to) || busyTaskId) return;
    setActionError(null);
    setBusyTaskId(task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: to } : t)));
    try {
      const updated = await moveMyTask(task.id, to);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setAnnouncement(`${updated.title} moved to ${BOARD_COLUMN_LABELS[updated.status]}.`);
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      setActionError(err instanceof Error ? err.message : "Could not move the task.");
    } finally {
      setBusyTaskId(null);
    }
  }

  function handleDragOver(event: DragEvent<HTMLElement>, column: TaskStatus) {
    if (!dragged || !canMove(dragged.status, column)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dropTarget !== column) setDropTarget(column);
  }

  function handleDrop(event: DragEvent<HTMLElement>, column: TaskStatus) {
    event.preventDefault();
    const task = dragged;
    setDragged(null);
    setDropTarget(null);
    if (task && canMove(task.status, column)) void handleMove(task, column);
  }

  if (loading) return <LoadingState message="Loading your tasks..." />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-primary">My Tasks</h1>
          <p className="mt-1 text-sm text-muted">
            Drag a card to another column, or use its buttons. Finished work goes to review before it is done.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void load();
          }}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition hover:border-primary sm:self-auto"
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </header>

      {(summary.overdue > 0 || summary.changesRequested > 0 || summary.inReview > 0) && (
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Summary">
          {summary.overdue > 0 && (
            <li className="rounded-full border border-red-200 bg-red-50 px-3 py-1 font-semibold text-red-700">
              {summary.overdue} overdue
            </li>
          )}
          {summary.changesRequested > 0 && (
            <li className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-semibold text-amber-800">
              {summary.changesRequested} with changes requested
            </li>
          )}
          {summary.inReview > 0 && (
            <li className="rounded-full border border-border bg-surface px-3 py-1 font-semibold text-foreground">
              {summary.inReview} waiting for review
            </li>
          )}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <div>
          <label htmlFor="task-search" className="mb-1 block text-sm font-medium text-foreground">
            Search
          </label>
          <div className="relative">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="task-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title or description"
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>
        <div>
          <label htmlFor="task-event" className="mb-1 block text-sm font-medium text-foreground">
            Event
          </label>
          <select id="task-event" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className={inputClass}>
            <option value="">All events</option>
            {events.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">No tasks yet</h2>
          <p className="mt-2 text-sm text-muted">
            When an admin assigns you a task, it appears here and you get a notification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((column) => {
            const columnTasks = visibleTasks.filter((task) => task.status === column);
            const isValidTarget = dragged !== null && canMove(dragged.status, column);
            const headingId = `column-${column}`;
            return (
              <section
                key={column}
                aria-labelledby={headingId}
                onDragOver={(event) => handleDragOver(event, column)}
                onDragLeave={() => setDropTarget((current) => (current === column ? null : current))}
                onDrop={(event) => handleDrop(event, column)}
                className={`flex min-h-48 flex-col gap-3 rounded-2xl border-2 p-3 transition ${
                  dropTarget === column
                    ? "border-primary bg-rose-soft"
                    : isValidTarget
                      ? "border-dashed border-primary/50 bg-background"
                      : "border-transparent bg-background"
                }`}
              >
                <div className="px-1">
                  <h2 id={headingId} className="flex items-center justify-between text-sm font-bold text-foreground">
                    {BOARD_COLUMN_LABELS[column]}
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-border">
                      {columnTasks.length}
                      <span className="sr-only"> tasks</span>
                    </span>
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">{COLUMN_HINTS[column]}</p>
                  {isValidTarget && dragged && (
                    <p className="mt-1 text-xs font-semibold text-primary">Drop to {moveLabel(dragged.status, column).toLowerCase()}</p>
                  )}
                </div>
                {columnTasks.length === 0 ? (
                  <p className="px-1 py-6 text-center text-xs text-muted">Nothing here.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {columnTasks.map((task) => (
                      <li key={task.id}>
                        <TaskCard
                          task={task}
                          busy={busyTaskId === task.id}
                          onOpen={(t) => setOpenTaskId(t.id)}
                          onMove={(t, to) => void handleMove(t, to)}
                          onDragStart={setDragged}
                          onDragEnd={() => {
                            setDragged(null);
                            setDropTarget(null);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <TaskDetailsDialog
        task={openTask}
        busy={openTask !== null && busyTaskId === openTask.id}
        onMove={(t, to) => void handleMove(t, to)}
        onClose={() => setOpenTaskId(null)}
      />
    </div>
  );
}
