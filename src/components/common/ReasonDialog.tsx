"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

const MIN_LENGTH = 5;
const MAX_LENGTH = 500;

type Props = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  /** Shown to the affected organization or person, so it should be clear. */
  reasonLabel?: string;
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
};

/**
 * Asks for a written reason before a consequential action (reject, suspend).
 * Uses the native <dialog> element for focus handling and Escape to close.
 */
export default function ReasonDialog({
  open,
  title,
  description,
  confirmLabel,
  reasonLabel = "Reason",
  onConfirm,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const fieldId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setReason("");
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError(`Please write at least ${MIN_LENGTH} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
        <div>
          <h2 id={titleId} className="font-display text-xl font-bold text-primary">
            {title}
          </h2>
          <p id={descriptionId} className="mt-1 text-sm text-muted">
            {description}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={fieldId} className="text-sm font-semibold text-foreground">
            {reasonLabel}
          </label>
          <textarea
            id={fieldId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            minLength={MIN_LENGTH}
            maxLength={MAX_LENGTH}
            rows={4}
            aria-invalid={error ? true : undefined}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <p className="text-xs text-muted">
            {reason.trim().length}/{MAX_LENGTH} characters
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition hover:bg-background disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Saving..." : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
