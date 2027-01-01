"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, User } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import ReasonDialog from "@/components/common/ReasonDialog";
import TaskThreadDialog from "@/components/tasks/TaskThreadDialog";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import { getAdminEvents } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import {
  getCrossEventTasks,
  getWorkload,
  listAssignableUsers,
  reviewTask,
} from "@/lib/tasks";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Event,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkloadRow,
} from "@/lib/types";

type AssignableUser = {
  id: string;
  fullName: string;
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-border bg-background text-muted",
  MEDIUM: "border-rose-border bg-rose-soft text-primary",
  HIGH: "border-red-200 bg-red-50 text-red-700",
};

export function TaskManagementSegment() {
  const [events, setEvents] = useState<Event[]>([]);
  const [users, setUsers] = useState<AssignableUser[]>([]);
  const [workload, setWorkload] = useState<WorkloadRow[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [eventFilter, setEventFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [error, setError] = useState("");

  // Review of tasks the assignee submitted (UNDER_REVIEW).
  const [reviewBusyId, setReviewBusyId] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [changesFor, setChangesFor] = useState<Task | null>(null);
  // Task whose comments, attachments and history are open.
  const [discussionFor, setDiscussionFor] = useState<Task | null>(null);

  async function submitReview(task: Task, decision: "APPROVE" | "REQUEST_CHANGES", note?: string) {
    setReviewBusyId(task.id);
    setReviewError("");
    setReviewNotice("");
    try {
      const updated = await reviewTask(task.eventId, task.id, decision, note);
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...updated, eventTitle: t.eventTitle } : t))
      );
      setReviewNotice(
        decision === "APPROVE"
          ? `"${task.title}" approved and marked completed.`
          : `Sent "${task.title}" back to ${task.assigneeName ?? "the assignee"} with your notes.`
      );
      setWorkload(await getWorkload());
    } finally {
      setReviewBusyId(null);
    }
  }

  async function handleApprove(task: Task) {
    try {
      await submitReview(task, "APPROVE");
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Could not approve the task.");
    }
  }

  const loadMetadataAndWorkload = useCallback(async () => {
    const [eventsData, usersData, workloadData] = await Promise.all([
      getAdminEvents(),
      listAssignableUsers(),
      getWorkload(),
    ]);
    setEvents(eventsData);
    setUsers(usersData);
    setWorkload(workloadData);
  }, []);

  const loadTasks = useCallback(async () => {
    const tasksData = await getCrossEventTasks({
      ...(eventFilter ? { eventId: eventFilter } : {}),
      ...(assigneeFilter ? { assignedTo: assigneeFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(overdueOnly ? { overdue: true } : {}),
    });
    setTasks(tasksData);
  }, [eventFilter, assigneeFilter, statusFilter, overdueOnly]);

  const loadAll = useCallback(async () => {
    setInitialLoading(true);
    setError("");
    try {
      await Promise.all([loadMetadataAndWorkload(), loadTasks()]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load task management data."
      );
    } finally {
      setInitialLoading(false);
    }
  }, [loadMetadataAndWorkload, loadTasks]);

  useEffect(() => {
    let active = true;
    setInitialLoading(true);
    setError("");

    Promise.all([
      getAdminEvents(),
      listAssignableUsers(),
      getWorkload(),
      getCrossEventTasks({}),
    ])
      .then(([eventsData, usersData, workloadData, tasksData]) => {
        if (!active) return;
        setEvents(eventsData);
        setUsers(usersData);
        setWorkload(workloadData);
        setTasks(tasksData);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load task management data."
        );
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const isFirstFilterRender = useRef(true);
  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }

    let active = true;
    setTasksLoading(true);
    setError("");

    loadTasks()
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load tasks."
        );
      })
      .finally(() => {
        if (active) setTasksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadTasks]);

  const selectClass =
    "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <div className="space-y-6">
      {/* Segment Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary">
            Task Management &amp; Workload
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Track assignments, milestone delivery schedules, and member
            ownership for cultural events.
          </p>
        </div>
      </div>

      {initialLoading ? (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <LoadingState message="Loading tasks and workload..." />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <ErrorState message={error} onRetry={loadAll} />
        </div>
      ) : (
        <>
          {/* Filters */}
          <section
            aria-label="Task filters"
            className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
              <div>
                <label
                  htmlFor="filter-event"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Event
                </label>
                <select
                  id="filter-event"
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="">All events</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-assignee"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Assignee
                </label>
                <select
                  id="filter-assignee"
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="">All members</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-status"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Status
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as TaskStatus | "")
                  }
                  className={selectClass}
                >
                  <option value="">All statuses</option>
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {TASK_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={overdueOnly}
                    onChange={(e) => setOverdueOnly(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Overdue only</span>
                </label>
              </div>
            </div>
          </section>

          {reviewNotice && (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {reviewNotice}
            </p>
          )}
          {reviewError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {reviewError}
            </p>
          )}

          {/* Tasks Grouped by Status */}
          <section aria-label="Tasks by status" className="space-y-4">
            {tasksLoading ? (
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
                <LoadingState message="Updating tasks..." />
              </div>
            ) : tasks.length === 0 ? (
              <EmptyState
                title="No tasks found"
                message="Try adjusting your filters or add tasks inside an event's planning workspace."
              />
            ) : (
              TASK_STATUSES.map((status) => {
                const group = tasks.filter((task) => task.status === status);
                if (group.length === 0) return null;

                return (
                  <section
                    key={status}
                    aria-label={TASK_STATUS_LABELS[status]}
                    className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
                  >
                    <h2 className="font-display mb-4 text-lg font-bold text-primary">
                      {TASK_STATUS_LABELS[status]} ({group.length})
                    </h2>

                    <ul className="space-y-3">
                      {group.map((task) => (
                        <li
                          key={task.id}
                          className="flex flex-col gap-3 rounded-2xl border border-border bg-background/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                  PRIORITY_STYLES[task.priority] ??
                                  PRIORITY_STYLES.MEDIUM
                                }`}
                              >
                                {TASK_PRIORITY_LABELS[task.priority] ??
                                  task.priority}
                              </span>

                              {task.isOverdue && (
                                <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                                  Overdue
                                </span>
                              )}

                              {task.eventId && (
                                <Link
                                  href={`/admin/events/${task.eventId}/plan`}
                                  className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >
                                  {task.eventTitle || "View event plan"}
                                </Link>
                              )}
                            </div>

                            <h3 className="font-display text-base font-bold text-foreground">
                              {task.title}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted sm:shrink-0">
                            <span className="inline-flex items-center gap-1.5">
                              <User
                                className="h-3.5 w-3.5 shrink-0 text-secondary"
                                aria-hidden="true"
                              />
                              <span>{task.assigneeName || "Unassigned"}</span>
                            </span>

                            {task.dueDate && (
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays
                                  className="h-3.5 w-3.5 shrink-0 text-secondary"
                                  aria-hidden="true"
                                />
                                <span>Due {formatDate(task.dueDate)}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2 sm:shrink-0">
                            <button
                              type="button"
                              onClick={() => setDiscussionFor(task)}
                              className="min-h-11 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:border-primary"
                            >
                              Discussion<span className="sr-only">: {task.title}</span>
                            </button>
                          </div>

                          {task.status === "UNDER_REVIEW" && (
                            <div className="flex flex-wrap gap-2 sm:shrink-0">
                              <button
                                type="button"
                                disabled={reviewBusyId === task.id}
                                onClick={() => void handleApprove(task)}
                                className="min-h-11 rounded-lg bg-primary px-3 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
                              >
                                Approve<span className="sr-only">: {task.title}</span>
                              </button>
                              <button
                                type="button"
                                disabled={reviewBusyId === task.id}
                                onClick={() => setChangesFor(task)}
                                className="min-h-11 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:border-primary disabled:opacity-60"
                              >
                                Request changes<span className="sr-only">: {task.title}</span>
                              </button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })
            )}
          </section>

          {/* Workload by Member */}
          <section
            aria-label="Workload by member"
            className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6"
          >
            <h2 className="font-display mb-4 text-xl font-bold text-primary">
              Workload by member
            </h2>

            {workload.length === 0 ? (
              <EmptyState
                title="No team workload yet"
                message="Active admin team members and their task counts will appear here."
              />
            ) : (
              <div
                tabIndex={0}
                aria-label="Workload by member table"
                className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <table className="w-full min-w-[480px] text-left text-sm">
                  <caption className="sr-only">
                    Workload by member showing open, overdue, and completed task
                    counts
                  </caption>
                  <thead className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3.5">
                        Member
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-right">
                        Open
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-right">
                        Overdue
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-right">
                        Completed
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {workload.map((row) => (
                      <tr key={row.userId} className="hover:bg-background/40">
                        <td className="px-4 py-3.5 font-medium text-foreground">
                          {row.fullName}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-foreground">
                          {row.open}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right tabular-nums ${
                            row.overdue > 0
                              ? "font-semibold text-red-700"
                              : "text-muted"
                          }`}
                        >
                          {row.overdue}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-foreground">
                          {row.completed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <TaskThreadDialog task={discussionFor} onClose={() => setDiscussionFor(null)} />

      <ReasonDialog
        open={changesFor !== null}
        title="Request changes"
        description={
          changesFor
            ? `"${changesFor.title}" goes back to ${changesFor.assigneeName ?? "the assignee"}'s in-progress column with your notes.`
            : ""
        }
        confirmLabel="Send back"
        reasonLabel="What should be changed?"
        onClose={() => setChangesFor(null)}
        onConfirm={async (note) => {
          if (changesFor) await submitReview(changesFor, "REQUEST_CHANGES", note);
        }}
      />
    </div>
  );
}
