"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createAgendaItem, updateAgendaItem } from "@/lib/agenda";
import { fromDateTimeLocal, toDateTimeLocal } from "@/lib/format";
import {
  AGENDA_TYPES,
  AGENDA_TYPE_LABELS,
  type AgendaInput,
  type AgendaItem,
  type AgendaItemType,
} from "@/lib/types";

type Props = {
  open: boolean;
  eventId: string;
  eventStartsAt: string;
  eventEndsAt: string;
  item: AgendaItem | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

type FormValues = {
  title: string;
  itemType: AgendaItemType;
  description: string;
  speakerName: string;
  location: string;
  startsAt: string;
  endsAt: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

function getDefaultEnd(eventStartsAt: string): string {
  const start = new Date(eventStartsAt);
  if (Number.isNaN(start.getTime())) return "";
  return toDateTimeLocal(new Date(start.getTime() + 30 * 60 * 1000).toISOString());
}

function buildInitialValues(
  item: AgendaItem | null,
  eventStartsAt: string
): FormValues {
  if (item) {
    return {
      title: item.title,
      itemType: item.itemType,
      description: item.description ?? "",
      speakerName: item.speakerName ?? "",
      location: item.location ?? "",
      startsAt: toDateTimeLocal(item.startsAt),
      endsAt: toDateTimeLocal(item.endsAt),
    };
  }
  return {
    title: "",
    itemType: "SESSION",
    description: "",
    speakerName: "",
    location: "",
    startsAt: toDateTimeLocal(eventStartsAt),
    endsAt: getDefaultEnd(eventStartsAt),
  };
}

export default function AgendaForm({
  open,
  eventId,
  eventStartsAt,
  eventEndsAt,
  item,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [values, setValues] = useState<FormValues>(() =>
    buildInitialValues(item, eventStartsAt)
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
      setValues(buildInitialValues(item, eventStartsAt));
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
  }, [open, item, eventStartsAt]);

  function handleFieldChange<K extends keyof FormValues>(
    field: K,
    value: FormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field] && field !== "startsAt" && field !== "endsAt") {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      if (field === "startsAt" || field === "endsAt") {
        delete next.startsAt;
        delete next.endsAt;
      }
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

    if (values.speakerName.trim().length > 100) {
      next.speakerName = "Speaker name must be 100 characters or fewer.";
    }

    if (values.location.trim().length > 150) {
      next.location = "Location must be 150 characters or fewer.";
    }

    const startDate = values.startsAt ? new Date(values.startsAt) : null;
    const endDate = values.endsAt ? new Date(values.endsAt) : null;
    const windowStart = new Date(eventStartsAt);
    const windowEnd = new Date(eventEndsAt);

    if (!startDate || Number.isNaN(startDate.getTime())) {
      next.startsAt = "Enter a valid start date and time.";
    } else if (
      !Number.isNaN(windowStart.getTime()) &&
      !Number.isNaN(windowEnd.getTime()) &&
      (startDate < windowStart || startDate > windowEnd)
    ) {
      next.startsAt = "Start time must be within the event window.";
    }

    if (!endDate || Number.isNaN(endDate.getTime())) {
      next.endsAt = "Enter a valid end date and time.";
    } else {
      if (
        startDate &&
        !Number.isNaN(startDate.getTime()) &&
        endDate <= startDate
      ) {
        next.endsAt = "End time must be after start time.";
      } else if (
        !Number.isNaN(windowStart.getTime()) &&
        !Number.isNaN(windowEnd.getTime()) &&
        (endDate < windowStart || endDate > windowEnd)
      ) {
        next.endsAt = "End time must be within the event window.";
      }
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

    const payload: AgendaInput = {
      title: values.title.trim(),
      itemType: values.itemType,
      description: values.description.trim(),
      speakerName: values.speakerName.trim() || null,
      location: values.location.trim() || null,
      startsAt: fromDateTimeLocal(values.startsAt),
      endsAt: fromDateTimeLocal(values.endsAt),
    };

    setSaving(true);
    try {
      if (item) {
        await updateAgendaItem(eventId, item.id, payload);
      } else {
        await createAgendaItem(eventId, payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not save agenda item."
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
            {item ? "Edit agenda item" : "Add agenda item"}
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
          <label htmlFor="agenda-title" className={labelClass}>
            Title *
          </label>
          <input
            ref={titleInputRef}
            id="agenda-title"
            type="text"
            maxLength={150}
            required
            value={values.title}
            onChange={(e) => handleFieldChange("title", e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "agenda-title-error" : undefined}
            className={inputClass}
            placeholder="Opening keynote"
            disabled={saving}
          />
          {fieldErrors.title && (
            <p id="agenda-title-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="agenda-type" className={labelClass}>
            Type
          </label>
          <select
            id="agenda-type"
            value={values.itemType}
            onChange={(e) =>
              handleFieldChange("itemType", e.target.value as AgendaItemType)
            }
            className={inputClass}
            disabled={saving}
          >
            {AGENDA_TYPES.map((type) => (
              <option key={type} value={type}>
                {AGENDA_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="agenda-start" className={labelClass}>
              Start *
            </label>
            <input
              id="agenda-start"
              type="datetime-local"
              required
              value={values.startsAt}
              onChange={(e) => handleFieldChange("startsAt", e.target.value)}
              aria-invalid={Boolean(fieldErrors.startsAt)}
              aria-describedby={
                fieldErrors.startsAt ? "agenda-start-error" : undefined
              }
              className={inputClass}
              disabled={saving}
            />
            {fieldErrors.startsAt && (
              <p id="agenda-start-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.startsAt}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="agenda-end" className={labelClass}>
              End *
            </label>
            <input
              id="agenda-end"
              type="datetime-local"
              required
              value={values.endsAt}
              onChange={(e) => handleFieldChange("endsAt", e.target.value)}
              aria-invalid={Boolean(fieldErrors.endsAt)}
              aria-describedby={
                fieldErrors.endsAt ? "agenda-end-error" : undefined
              }
              className={inputClass}
              disabled={saving}
            />
            {fieldErrors.endsAt && (
              <p id="agenda-end-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.endsAt}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="agenda-speaker" className={labelClass}>
              Speaker
            </label>
            <input
              id="agenda-speaker"
              type="text"
              maxLength={100}
              value={values.speakerName}
              onChange={(e) => handleFieldChange("speakerName", e.target.value)}
              aria-invalid={Boolean(fieldErrors.speakerName)}
              aria-describedby={
                fieldErrors.speakerName ? "agenda-speaker-error" : undefined
              }
              className={inputClass}
              placeholder="Optional"
              disabled={saving}
            />
            {fieldErrors.speakerName && (
              <p id="agenda-speaker-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.speakerName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="agenda-location" className={labelClass}>
              Location
            </label>
            <input
              id="agenda-location"
              type="text"
              maxLength={150}
              value={values.location}
              onChange={(e) => handleFieldChange("location", e.target.value)}
              aria-invalid={Boolean(fieldErrors.location)}
              aria-describedby={
                fieldErrors.location ? "agenda-location-error" : undefined
              }
              className={inputClass}
              placeholder="Optional"
              disabled={saving}
            />
            {fieldErrors.location && (
              <p id="agenda-location-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.location}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="agenda-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="agenda-description"
            rows={3}
            value={values.description}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            className={inputClass}
            placeholder="Session details or notes..."
            disabled={saving}
          />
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
            {saving ? "Saving..." : item ? "Save changes" : "Add item"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
