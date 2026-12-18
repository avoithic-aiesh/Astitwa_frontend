"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createTask, updateTask } from "@/lib/tasks";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Task,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/types";

type AssignableUser = {
  id: string;
  fullName: string;
};

type Props = {
  open: boolean;
  eventId: string;
  task: Task | null;
  users: AssignableUser[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

type FormValues = {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedTo: string;
  dueDate: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

function buildInitialValues(task: Task | null): FormValues {
  if (task) {
    return {
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      status: task.status,
      assignedTo: task.assignedTo ?? "",
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
    };
  }
  return {
    title: "",
    description: "",
    priority: "MEDIUM",
    status: "BACKLOG",
    assignedTo: "",
    dueDate: "",
  };
}

export default function TaskForm({
  open,
  eventId,
  task,
  users,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [values, setValues] = useState<FormValues>(() =>
    buildInitialValues(task)
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setValues(buildInitialValues(task));
      setFieldErrors({});
      setServerError("");

      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open, task]);

  function handleFieldChange<K extends keyof FormValues>(
    field: K,
    value: FormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const trimmedTitle = values.title.trim();

    if (!trimmedTitle) {
      next.title = "Title is required.";
    } else if (trimmedTitle.length > 150) {
      next.title = "Title must be 150 characters or fewer.";
    }

    if (values.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) {
      next.dueDate = "Enter a valid due date.";
    }

    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    setServerError("");
    const nextErrors = validate();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: TaskInput = {
      title: values.title.trim(),
      description: values.description.trim(),
      priority: values.priority,
      status: values.status,
      assignedTo: values.assignedTo || null,
      dueDate: values.dueDate || null,
    };

    setSaving(true);
    try {
      if (task) {
        await updateTask(eventId, task.id, payload);
      } else {
        await createTask(eventId, payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not save task."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";
  const labelClass = "mb-1.5 block text-sm font-medium text-foreground";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      onClose={() => {
        if (open && !saving) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/50 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
          <h2 id={titleId} className="font-display text-xl font-bold text-foreground">
            {task ? "Edit task" : "Add task"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-sm font-medium text-muted transition-colors hover:bg-rose-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <div>
          <label htmlFor="task-title" className={labelClass}>
            Title *
          </label>
          <input
            ref={titleInputRef}
            id="task-title"
            type="text"
            maxLength={150}
            required
            value={values.title}
            onChange={(e) => handleFieldChange("title", e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "task-title-error" : undefined}
            className={inputClass}
            placeholder="Confirm stage audio setup"
            disabled={saving}
          />
          {fieldErrors.title && (
            <p id="task-title-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="task-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={values.description}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            className={inputClass}
            placeholder="Task details and requirements..."
            disabled={saving}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="task-priority"
              value={values.priority}
              onChange={(e) =>
                handleFieldChange("priority", e.target.value as TaskPriority)
              }
              className={inputClass}
              disabled={saving}
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {TASK_PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-status" className={labelClass}>
              Status
            </label>
            <select
              id="task-status"
              value={values.status}
              onChange={(e) =>
                handleFieldChange("status", e.target.value as TaskStatus)
              }
              className={inputClass}
              disabled={saving}
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {TASK_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-assignee" className={labelClass}>
              Assignee
            </label>
            <select
              id="task-assignee"
              value={values.assignedTo}
              onChange={(e) => handleFieldChange("assignedTo", e.target.value)}
              className={inputClass}
              disabled={saving}
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-due-date" className={labelClass}>
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={values.dueDate}
              onChange={(e) => handleFieldChange("dueDate", e.target.value)}
              aria-invalid={Boolean(fieldErrors.dueDate)}
              aria-describedby={
                fieldErrors.dueDate ? "task-due-date-error" : undefined
              }
              className={inputClass}
              disabled={saving}
            />
            {fieldErrors.dueDate && (
              <p id="task-due-date-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.dueDate}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 cursor-pointer rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : task ? "Save changes" : "Add task"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
