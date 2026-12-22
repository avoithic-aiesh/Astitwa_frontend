"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  ListChecks,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { getAdminEvents } from "@/lib/admin";
import {
  createEventTask,
  deleteEventTask,
  getAllTasks,
  getTeamWorkload,
  updateEventTask,
} from "@/lib/tasks";
import type { Event, EventTask, TeamWorkloadItem } from "@/lib/types";

export function AdminTaskTrackingSection({
  showWorkspaceLink = true,
}: {
  showWorkspaceLink?: boolean;
}) {
  const [tasks, setTasks] = useState<EventTask[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [workload, setWorkload] = useState<TeamWorkloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newEventId, setNewEventId] = useState("");
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [taskList, eventList, teamLoad] = await Promise.all([
        getAllTasks(),
        getAdminEvents(),
        getTeamWorkload(),
      ]);
      setTasks(taskList);
      setEvents(eventList);
      setWorkload(teamLoad);
      if (eventList.length > 0) {
        setNewEventId((prev) => prev || eventList[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    const pending = total - completed;
    const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const remainingPct = total > 0 ? 100 - completedPct : 0;
    return { total, completed, pending, completedPct, remainingPct };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (filter === "pending") {
      return tasks.filter((t) => t.status !== "COMPLETED");
    }
    if (filter === "completed") {
      return tasks.filter((t) => t.status === "COMPLETED");
    }
    return tasks;
  }, [tasks, filter]);

  const upcomingTimeline = useMemo(() => {
    return [...events]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 4);
  }, [events]);

  async function toggleTask(task: EventTask) {
    const nextStatus =
      task.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED";
    try {
      const updated = await updateEventTask(task.eventId, task.id, {
        status: nextStatus,
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      getTeamWorkload().then(setWorkload).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
    }
  }

  async function removeTask(task: EventTask) {
    try {
      await deleteEventTask(task.eventId, task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      getTeamWorkload().then(setWorkload).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    }
  }

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title || !newEventId) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createEventTask(newEventId, {
        title,
        status: "BACKLOG",
        assignedTo: newAssigneeId || null,
        dueDate: newDueDate || null,
      });
      setTasks((prev) => [created, ...prev]);
      setNewTaskTitle("");
      setNewDueDate("");
      getTeamWorkload().then(setWorkload).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create task.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-8 text-center text-xs text-[#78716C] shadow-xs">
        Loading organization tasks &amp; workload...
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-700"
      >
        <span>Unable to load task tracking: {error}</span>
        <button
          type="button"
          onClick={loadData}
          className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Milestone Progress Card */}
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF4F5] text-[#702832]">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B69252]">
                Task &amp; Milestone Tracking
              </p>
              <h2 className="font-serif text-xl font-bold text-[#702832]">
                {stats.total === 0
                  ? "No tasks recorded yet"
                  : `${stats.completedPct}% Completed · ${stats.remainingPct}% Remaining`}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed: {stats.completed}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-800">
              <Clock className="h-3.5 w-3.5" />
              Pending: {stats.pending}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-1 text-[#292524]">
              <ListChecks className="h-3.5 w-3.5 text-[#702832]" />
              Checklist: {stats.total}
            </span>
            {showWorkspaceLink && (
              <Link
                href="/admin/task-management"
                className="rounded-lg border border-[#702832]/30 px-3 py-1 text-xs font-semibold text-[#702832] transition hover:bg-[#702832] hover:text-white"
              >
                Full View →
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#F5F1EC]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#702832] to-[#B69252] transition-all duration-300"
              style={{ width: `${stats.completedPct}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-[#78716C]">
            <span>
              {stats.completed} of {stats.total} tasks completed
            </span>
            <span className="font-semibold text-[#702832]">
              {stats.remainingPct}% remaining
            </span>
          </div>
        </div>
      </div>

      {/* Checklist + Event Timeline & Team Workload */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Database Tasks */}
        <div className="flex flex-col rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs xl:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#702832]">
                Event Tasks &amp; Deliverables
              </h3>
              <p className="text-xs text-[#78716C]">
                Stored in database per event — click any task to toggle completion.
              </p>
            </div>

            <div className="flex rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] p-0.5 text-xs font-semibold">
              {(
                [
                  { id: "all", label: `All (${stats.total})` },
                  { id: "pending", label: `Pending (${stats.pending})` },
                  { id: "completed", label: `Completed (${stats.completed})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    filter === tab.id
                      ? "bg-[#702832] text-white"
                      : "text-[#78716C] hover:text-[#292524]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {events.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/50 p-6 text-center text-xs text-[#78716C]">
              Create an event first before adding event tasks.
            </div>
          ) : (
            <form
              onSubmit={handleAddTask}
              className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a task..."
                className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:col-span-5 text-[#292524] outline-none focus:border-[#702832]"
              />
              <select
                aria-label="Target event"
                value={newEventId}
                onChange={(e) => setNewEventId(e.target.value)}
                className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-2 text-xs font-semibold text-[#292524] outline-none sm:col-span-3"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Assign team member"
                value={newAssigneeId}
                onChange={(e) => setNewAssigneeId(e.target.value)}
                className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-2 text-xs font-semibold text-[#292524] outline-none sm:col-span-2"
              >
                <option value="">Unassigned</option>
                {workload.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.fullName}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={submitting || !newTaskTitle.trim()}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#702832] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5C1E26] disabled:opacity-50 sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          )}

          {visibleTasks.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/40 p-8 text-center text-xs text-[#78716C]">
              No tasks in this view.
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {visibleTasks.map((task) => {
                const isDone = task.status === "COMPLETED";
                return (
                  <li
                    key={task.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 transition ${
                      isDone
                        ? "border-emerald-200/80 bg-emerald-50/35"
                        : "border-[#E8E1D7] bg-[#F8F5EE]/40 hover:border-[#B69252]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task)}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      {isDone ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#702832]" />
                      )}
                      <div>
                        <p
                          className={`text-xs sm:text-sm font-medium ${
                            isDone
                              ? "text-[#78716C] line-through"
                              : "text-[#292524]"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          {task.eventTitle || "Event"} ·{" "}
                          {task.assigneeName || "Unassigned"}
                          {task.dueDate
                            ? ` · Due ${task.dueDate.slice(0, 10)}`
                            : ""}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isDone
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-[#FDF4F5] text-[#702832]"
                        }`}
                      >
                        {isDone ? "Completed" : task.status.replace(/_/g, " ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTask(task)}
                        aria-label={`Remove ${task.title}`}
                        className="rounded-lg p-1 text-[#78716C] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Real Event Timeline + Organization Team Workload */}
        <div className="space-y-6 xl:col-span-5">
          {/* Timeline from Real Events */}
          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-[#E8E1D7] pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#702832]" />
                <h3 className="font-serif text-lg font-bold text-[#702832]">
                  Event Timeline
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#B69252]">
                {upcomingTimeline.length} Events
              </span>
            </div>

            {upcomingTimeline.length === 0 ? (
              <p className="text-xs text-[#78716C]">
                No scheduled events in your organization timeline yet.
              </p>
            ) : (
              <ol className="relative ml-2 space-y-4 border-l-2 border-[#E8E1D7] pl-5">
                {upcomingTimeline.map((ev) => {
                  const isPast = new Date(ev.endsAt).getTime() < Date.now();
                  return (
                    <li key={ev.id} className="relative">
                      <span
                        className={`absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white ${
                          isPast
                            ? "bg-emerald-600"
                            : ev.status === "PUBLISHED"
                            ? "bg-[#702832] ring-4 ring-[#F5D7B9]"
                            : "bg-[#E8E1D7]"
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold text-[#292524]">
                          {ev.title}
                        </p>
                        <span className="text-[11px] font-semibold text-[#B69252]">
                          {new Date(ev.startsAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#78716C]">
                        {ev.venue} · {ev.status}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Real Team Workload from /api/tasks/workload */}
          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-[#E8E1D7] pb-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#702832]" />
                <h3 className="font-serif text-lg font-bold text-[#702832]">
                  Team Workload
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#78716C]">
                {workload.length} Admins
              </span>
            </div>

            {workload.length === 0 ? (
              <p className="text-xs text-[#78716C]">
                No organization admins assigned yet.
              </p>
            ) : (
              <div className="space-y-3">
                {workload.map((member) => {
                  const initials = member.fullName
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/40 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#702832]/10 text-xs font-bold text-[#702832]">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs sm:text-sm font-semibold text-[#292524]">
                            {member.fullName}
                          </p>
                          <p className="truncate text-[11px] text-[#78716C]">
                            {member.open} open · {member.completed} completed
                            {member.overdue > 0
                              ? ` · ${member.overdue} overdue`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full border border-[#E8E1D7] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#702832]">
                        {member.open > 0 ? "Active" : "Clear"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
