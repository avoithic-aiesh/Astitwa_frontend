"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { getEventDraft } from "@/lib/ai";
import type { ApiError } from "@/lib/api";
import type { EventDraft, EventDraftContext } from "@/lib/types";

// Form fields an applied draft can change (the title is never changed).
export type DraftableField =
  | "description"
  | "category"
  | "tags"
  | "venue"
  | "startsAt"
  | "endsAt";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Form fields the organizer already filled; sent to the AI as context. */
  context: EventDraftContext;
  /** Current form values, to warn which ones Apply would replace. */
  current: Record<DraftableField, string>;
  /** Puts the reviewed draft into the form. Never saves. */
  onApply: (draft: EventDraft) => void;
  disabled?: boolean;
  inputClass: string;
};

const MIN_NOTES = 10;
const MAX_NOTES = 1000;
const TIMEOUT_MS = 25000;

const FIELD_LABELS: Record<DraftableField, string> = {
  description: "description",
  category: "category",
  tags: "tags",
  venue: "venue",
  startsAt: "start date and time",
  endsAt: "end date and time",
};

// Draft value for a field, as the form would hold it ("" when the AI suggested nothing).
function draftValue(draft: EventDraft, field: DraftableField): string {
  if (field === "tags") return draft.tags.join(", ");
  return draft[field] ?? "";
}

// "2027-01-15T10:00" (Nepal local time) -> readable date and time.
function formatLocal(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function errorMessage(err: unknown, timedOut: boolean): string {
  if (timedOut) {
    return "The AI assistant took too long to answer. Please try again, or fill in the form yourself.";
  }
  if ((err as ApiError)?.status === 503) {
    return "AI assistant isn't set up yet. You can fill in the form yourself.";
  }
  return err instanceof Error && err.message
    ? err.message
    : "Could not generate a draft. Please try again.";
}

export default function AiDescriptionField({
  id,
  value,
  onChange,
  context,
  current,
  onApply,
  disabled = false,
  inputClass,
}: Props) {
  const helpId = `${id}-ai-help`;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // Cancel a request still running when the form unmounts.
  useEffect(() => () => controllerRef.current?.abort(), []);

  const notesLength = value.trim().length;
  const notesFit = notesLength >= MIN_NOTES && notesLength <= MAX_NOTES;
  const canGenerate = notesFit && !loading && !disabled;

  async function handleGenerate() {
    if (!canGenerate) return;

    const controller = new AbortController();
    controllerRef.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);

    setLoading(true);
    setError("");
    setDraft(null);

    try {
      setDraft(await getEventDraft({ notes: value.trim(), context }, controller.signal));
    } catch (err) {
      if (controller.signal.aborted && !timedOut) return; // unmounted
      setError(errorMessage(err, timedOut));
    } finally {
      clearTimeout(timer);
      if (controllerRef.current === controller) controllerRef.current = null;
      setLoading(false);
    }
  }

  function handleApply() {
    if (!draft) return;
    onApply(draft);
    setDraft(null);
  }

  // Filled fields the draft would overwrite with a different value.
  const replaced = draft
    ? (Object.keys(FIELD_LABELS) as DraftableField[]).filter((field) => {
        const next = draftValue(draft, field);
        return next !== "" && current[field].trim() !== "" && current[field].trim() !== next;
      })
    : [];

  // The form has no address or city fields, so don't ask the organizer for them.
  const missing = draft
    ? draft.missingInfo.filter((item) => item !== "address" && item !== "city")
    : [];

  const suggestedRows: [string, string][] = draft
    ? (
        [
          ["Category", draft.category ?? ""],
          ["Tags", draft.tags.join(", ")],
          ["Venue", draft.venue ?? ""],
          ["Starts", draft.startsAt ? formatLocal(draft.startsAt) : ""],
          ["Ends", draft.endsAt ? formatLocal(draft.endsAt) : ""],
        ] as [string, string][]
      ).filter(([, text]) => text !== "")
    : [];

  const buttonBase =
    "inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          Event Description
        </label>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!canGenerate}
          aria-label="Draft with AI from these notes"
          aria-describedby={helpId}
          title="Draft with AI"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-rose-border bg-rose-soft text-primary transition hover:bg-rose-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles aria-hidden="true" className={`h-5 w-5 ${loading ? "animate-pulse" : ""}`} />
        </button>
      </div>

      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        placeholder="Describe your event, or write rough notes and press the sparkle button"
        rows={5}
        aria-describedby={helpId}
        disabled={disabled || loading}
      />

      <p id={helpId} className="mt-1 text-xs text-muted">
        Rough notes are fine. Press the sparkle button and the AI will polish them and fill in
        the venue and dates you mention. It will not invent details.
        {notesLength > MAX_NOTES && ` The AI works on notes of up to ${MAX_NOTES} characters (now ${notesLength}).`}
      </p>

      {loading && (
        <p role="status" className="mt-2 text-sm text-muted">
          Generating draft...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {draft && (
        <div
          role="region"
          aria-label="Suggested draft"
          className="mt-3 space-y-4 rounded-lg border border-rose-border bg-rose-soft p-4"
        >
          <p className="text-sm font-semibold text-foreground">Suggested draft (not applied yet)</p>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-medium text-muted">Description</dt>
              <dd className="whitespace-pre-line text-foreground">{draft.description}</dd>
            </div>
            {suggestedRows.map(([label, text]) => (
              <div key={label}>
                <dt className="font-medium text-muted">{label}</dt>
                <dd className="text-foreground">{text}</dd>
              </div>
            ))}
          </dl>

          {missing.length > 0 && (
            <p className="rounded-lg bg-surface p-3 text-sm text-foreground">
              You still need to add: {missing.join(", ")}
            </p>
          )}

          {replaced.length > 0 && (
            <p className="text-sm font-medium text-gold-text">
              This will replace what you wrote in: {replaced.map((f) => FIELD_LABELS[f]).join(", ")}.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleApply}
              className={`${buttonBase} bg-primary text-white hover:bg-primary-hover`}
            >
              Apply to form
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className={`${buttonBase} border border-border bg-surface text-foreground hover:border-primary hover:text-primary`}
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
