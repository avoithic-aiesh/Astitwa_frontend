"use client";

import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { CalendarDaysIcon } from "@/components/dashboard/icons/AdminIcons";
import {
  EVENT_CATEGORIES,
  type Event,
  type EventDraft,
  type EventDraftContext,
  type EventStatus,
  type ScheduleConflict,
} from "@/lib/types";
import AiDescriptionField from "./AiDescriptionField";
import {
  createEvent,
  deleteEvent,
  updateEvent,
  type CreateEventData,
} from "@/lib/admin";
import { checkScheduleConflict } from "@/lib/events";
import { useAuth } from "@/components/auth/AuthContext";
import { canPublishEvents } from "@/lib/roles";
import { ACCEPTED_IMAGE_ACCEPT, imageFileProblem, uploadImage } from "@/lib/media";

type Props = {
  event?: Event;
  onSuccess: (event: Event) => void;
  onDeleted?: () => void;
};

type FormValues = {
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  capacity: string;
  status: EventStatus;
  photoUrl: string;
  category: string;
  /** Comma-separated in the input; sent as a list. */
  tags: string;
};

function parseTags(text: string): string[] {
  const tags = text.split(",").map((tag) => tag.trim()).filter(Boolean);
  return Array.from(new Set(tags));
}

function toLocalDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function openPicker(input: HTMLInputElement | null) {
  if (!input) return;

  try {
    input.showPicker?.();
  } catch {
    input.focus();
  }
}

const statusLabels: Record<EventStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
};

const statusTransitions: Record<EventStatus, EventStatus[]> = {
  DRAFT: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["DRAFT", "CANCELLED"],
  CANCELLED: ["PUBLISHED"],
};

export default function EventForm({ event, onSuccess, onDeleted }: Props) {
  const [values, setValues] = useState<FormValues>({
    title: event?.title ?? "",
    description: event?.description ?? "",
    venue: event?.venue ?? "",
    startsAt: event ? toLocalDateTime(event.startsAt) : "",
    endsAt: event ? toLocalDateTime(event.endsAt) : "",
    capacity: event ? String(event.capacity) : "",
    status: event?.status ?? "DRAFT",
    photoUrl:
      event?.imageUrl ||
      event?.image ||
      (event?.images && event.images.length > 0 ? event.images[0] : "") ||
      "",
    category: event?.category ?? "",
    tags: (event?.tags ?? []).join(", "),
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [hasConflict, setHasConflict] = useState(false);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);

  const { user } = useAuth();
  // Unverified organizations can keep drafts but not make events public.
  const canPublish = canPublishEvents(user);

  const isEditing = Boolean(event);
  const statusOptions: EventStatus[] = event
    ? [event.status, ...statusTransitions[event.status]]
    : ["DRAFT", "PUBLISHED"];

  function handleChange(field: keyof FormValues, value: string) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Only fields the admin already filled are sent to the AI as context.
  function buildAiContext(): EventDraftContext {
    const context: EventDraftContext = {};
    const text = ["title", "venue", "startsAt", "endsAt", "category"] as const;
    for (const key of text) {
      const value = values[key].trim();
      if (value) context[key] = value;
    }
    const capacity = Number(values.capacity);
    if (Number.isInteger(capacity) && capacity > 0) context.capacity = capacity;
    return context;
  }

  // Puts a reviewed AI draft into the form. The organizer's title and the
  // capacity are never changed, other fields only when the AI suggested a
  // value, and nothing is saved.
  function applyDraft(draft: EventDraft) {
    setValues((previous) => ({
      ...previous,
      description: draft.description,
      ...(draft.category ? { category: draft.category } : {}),
      ...(draft.tags.length > 0 ? { tags: draft.tags.join(", ") } : {}),
      ...(draft.venue ? { venue: draft.venue } : {}),
      ...(draft.startsAt ? { startsAt: draft.startsAt } : {}),
      ...(draft.endsAt ? { endsAt: draft.endsAt } : {}),
    }));
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const problem = imageFileProblem(file);
    if (problem) {
      setError(problem);
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    setError("");

    try {
      const url = await uploadImage(file);
      setValues((previous) => ({ ...previous, photoUrl: url }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload the image."
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  function validate(): string | null {
    if (!values.title.trim()) return "Event title is required.";
    if (!values.venue.trim()) return "Venue is required.";

    if (!values.startsAt || !values.endsAt) {
      return "Start and end date/time are required.";
    }

    const start = new Date(values.startsAt);
    const end = new Date(values.endsAt);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return "Please enter valid dates and times.";
    }

    if (end <= start) {
      return "End date/time must be after the start date/time.";
    }

    const capacity = Number(values.capacity);

    if (
      !values.capacity.trim() ||
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      return "Capacity must be a positive whole number.";
    }

    const tags = parseTags(values.tags);

    if (tags.length > 10) return "Use at most 10 tags.";
    if (tags.some((tag) => tag.length > 30)) {
      return "Each tag must be 30 characters or fewer.";
    }

    const photo = values.photoUrl.trim();

    if (photo) {
      if (photo.length > 500) {
        return "Event photo URL must be 500 characters or fewer.";
      }

      let isHttpImage = false;

      try {
        const url = new URL(photo);
        isHttpImage = url.protocol === "http:" || url.protocol === "https:";
      } catch {
        // Invalid URL.
      }

      if (!isHttpImage) {
        return "Event photo must be a hosted http(s) image URL.";
      }
    }

    return null;
  }

  async function checkForConflict() {
    if (!values.venue || !values.startsAt || !values.endsAt) {
      setHasConflict(false);
      setConflicts([]);
      return;
    }

    try {
      const res = await checkScheduleConflict(
        values.venue,
        values.startsAt,
        values.endsAt,
        event?.id
      );
      const conflicts = res.conflicts || [];
      setConflicts(conflicts);
      setHasConflict(conflicts.length > 0);
    } catch (err) {
      setHasConflict(false);
      setConflicts([]);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    // Check for schedule conflicts before submission
    await checkForConflict();
    if (hasConflict) {
      setError(
        `Schedule conflict detected ${conflicts.length > 1 ? "with " + conflicts.length + " other events" : ""}.`
      );
      return;
    }

    const photo = values.photoUrl.trim();

    const data: CreateEventData = {
      title: values.title.trim(),
      description: values.description.trim(),
      venue: values.venue.trim(),
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      capacity: Number(values.capacity),
      category: values.category || null,
      tags: parseTags(values.tags),
      status: values.status,
      ...(photo ? { imageUrl: photo } : {}),
    };

    try {
      setSaving(true);

      let savedEvent: Event;

      if (event) {
        savedEvent = await updateEvent(event.id, {
          ...data,
          ...(values.status !== event.status ? { status: values.status } : {}),
        });
      } else {
        savedEvent = await createEvent(data);
      }

      onSuccess(savedEvent);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!event) return;

    const confirmed = window.confirm(
      `Delete "${event.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      await deleteEvent(event.id);
      onDeleted?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete the event."
      );
    } finally {
      setDeleting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

  const labelClass = "mb-2 block text-sm font-medium text-foreground";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="title" className={labelClass}>
          Event Title *
        </label>
        <input
          id="title"
          type="text"
          value={values.title}
          onChange={(e) => handleChange("title", e.target.value)}
          className={inputClass}
          placeholder="Enter event title"
          maxLength={200}
          required
          disabled={saving}
        />
      </div>

      <AiDescriptionField
        id="description"
        value={values.description}
        onChange={(value) => handleChange("description", value)}
        context={buildAiContext()}
        current={{
          description: values.description,
          category: values.category,
          tags: values.tags,
          venue: values.venue,
          startsAt: values.startsAt,
          endsAt: values.endsAt,
        }}
        onApply={applyDraft}
        disabled={saving}
        inputClass={inputClass}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className={labelClass}>
            Category
          </label>
          <select
            id="category"
            value={values.category}
            onChange={(e) => handleChange("category", e.target.value)}
            className={inputClass}
            disabled={saving}
          >
            <option value="">None</option>
            {/* Keep an older category that is not in the list, so editing does not drop it. */}
            {values.category &&
              !(EVENT_CATEGORIES as readonly string[]).includes(values.category) && (
                <option value={values.category}>{values.category}</option>
              )}
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tags" className={labelClass}>
            Tags
          </label>
          <input
            id="tags"
            type="text"
            value={values.tags}
            onChange={(e) => handleChange("tags", e.target.value)}
            className={inputClass}
            placeholder="e.g. tech, beginners"
            aria-describedby="tags-help"
            disabled={saving}
          />
          <p id="tags-help" className="mt-1 text-xs text-muted">
            Separate tags with commas. Up to 10, each up to 30 characters.
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="venue" className={labelClass}>
          Venue *
        </label>
        <input
          id="venue"
          type="text"
          value={values.venue}
          onChange={(e) => {
            handleChange("venue", e.target.value);
            checkForConflict();
          }}
          className={inputClass}
          placeholder="Enter event venue"
          maxLength={200}
          required
          disabled={saving}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="startsAt" className={labelClass}>
            Start Date &amp; Time *
          </label>
          <div className="relative">
            <input
              id="startsAt"
              type="datetime-local"
              value={values.startsAt}
              onChange={(e) => {
                handleChange("startsAt", e.target.value);
                checkForConflict();
              }}
              onClick={(e) => openPicker(e.currentTarget)}
              className={`${inputClass} datetime-local-input pr-10`}
              required
              disabled={saving}
            />
            <button
              type="button"
              onClick={(e) => openPicker(e.currentTarget.parentElement?.querySelector("input") ?? null)}
              aria-label="Open start date and time picker"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-primary transition-colors hover:bg-rose-soft disabled:opacity-60"
              disabled={saving}
            >
              <CalendarDaysIcon size={18} />
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="endsAt" className={labelClass}>
            End Date &amp; Time *
          </label>
          <div className="relative">
            <input
              id="endsAt"
              type="datetime-local"
              value={values.endsAt}
              onChange={(e) => {
                handleChange("endsAt", e.target.value);
                checkForConflict();
              }}
              onClick={(e) => openPicker(e.currentTarget)}
              className={`${inputClass} datetime-local-input pr-10`}
              required
              disabled={saving}
            />
            <button
              type="button"
              onClick={(e) => openPicker(e.currentTarget.parentElement?.querySelector("input") ?? null)}
              aria-label="Open end date and time picker"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-primary transition-colors hover:bg-rose-soft disabled:opacity-60"
              disabled={saving}
            >
              <CalendarDaysIcon size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="capacity" className={labelClass}>
            Maximum Capacity *
          </label>
          <input
            id="capacity"
            type="number"
            min="1"
            step="1"
            value={values.capacity}
            onChange={(e) => handleChange("capacity", e.target.value)}
            className={inputClass}
            placeholder="e.g. 100"
            required
            disabled={saving}
          />
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            {isEditing ? "Event Status" : "Save Event As"}
          </label>
          <select
            id="status"
            value={values.status}
            onChange={(e) => handleChange("status", e.target.value)}
            className={inputClass}
            disabled={saving}
            aria-describedby={canPublish ? undefined : "status-publish-hint"}
          >
            {statusOptions.map((status) => (
              <option
                key={status}
                value={status}
                disabled={
                  status === "PUBLISHED" && !canPublish && event?.status !== "PUBLISHED"
                }
              >
                {statusLabels[status]}
              </option>
            ))}
          </select>
          {!canPublish && (
            <p id="status-publish-hint" className="mt-1 text-xs text-muted">
              Publishing is available once your organization is verified.
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            Event Photo / Poster
          </span>
          <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-secondary">
            Optional
          </span>
        </div>
        <p className="mb-3 text-xs text-muted">
          Upload a poster (JPEG, PNG or WebP up to 5 MB), or paste a hosted
          image URL below.
        </p>

        <div className="flex items-start gap-5">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-rose-soft">
            {values.photoUrl.trim() ? (
              <Image
                src={values.photoUrl.trim()}
                alt="Event photo preview"
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center px-2 text-center text-[10px] font-semibold uppercase tracking-wide text-muted">
                No photo
              </span>
            )}
          </div>

          <div className="flex-1 space-y-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-primary/40 bg-rose-soft px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-rose-tint">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 16V4m0 0L8 8m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
              {uploadingPhoto ? "Uploading..." : "Upload Photo"}
              <input
                type="file"
                accept={ACCEPTED_IMAGE_ACCEPT}
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={saving || uploadingPhoto}
              />
            </label>

            <input
              type="url"
              value={values.photoUrl}
              onChange={(e) => handleChange("photoUrl", e.target.value)}
              className={inputClass}
              placeholder="Or paste an image URL (https://...)"
              disabled={saving || uploadingPhoto}
            />

            {values.photoUrl && (
              <button
                type="button"
                onClick={() => handleChange("photoUrl", "")}
                className="cursor-pointer text-xs font-semibold text-muted transition-colors hover:text-red-600"
                disabled={saving || uploadingPhoto}
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {hasConflict && (
        <p
          role="alert"
          className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700 mb-3"
        >
          <strong>Schedule conflict:</strong> This event overlaps with{" "}
          {conflicts.length > 1 ? (
            <span>{conflicts.length} other events</span>
          ) : (
            <span>{conflicts[0].title}</span>
          )} from {conflicts[0].startsAt} to {conflicts[0].endsAt}.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <button
          type="submit"
          disabled={saving || deleting || uploadingPhoto}
          className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving
            ? "Saving..."
            : uploadingPhoto
            ? "Uploading..."
            : isEditing
            ? "Save Changes"
            : "Create Event"}
        </button>

        {isEditing && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving || deleting || uploadingPhoto}
            className="rounded-lg border border-red-200 px-6 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        )}
      </div>
    </form>
  );
}
