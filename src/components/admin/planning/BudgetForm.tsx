"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { setBudget } from "@/lib/budget";
import type { Budget } from "@/lib/types";

type Props = {
  open: boolean;
  eventId: string;
  budget: Budget;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

type FieldErrors = {
  totalBudget?: string;
  currency?: string;
};

export default function BudgetForm({
  open,
  eventId,
  budget,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [totalBudget, setTotalBudget] = useState(() =>
    String(budget.totalBudget ?? 0)
  );
  const [currency, setCurrency] = useState(() => budget.currency || "NPR");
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
      setTotalBudget(String(budget.totalBudget ?? 0));
      setCurrency(budget.currency || "NPR");
      setFieldErrors({});
      setServerError("");

      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        amountInputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open, budget]);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const parsedAmount = Number(totalBudget);

    if (
      totalBudget.trim() === "" ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount < 0
    ) {
      next.totalBudget = "Total budget must be 0 or greater.";
    }

    const trimmedCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(trimmedCurrency)) {
      next.currency = "Currency must be a 3-letter code (e.g. NPR, USD).";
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

    setSaving(true);
    try {
      await setBudget(eventId, {
        totalBudget: Number(totalBudget),
        currency: currency.trim().toUpperCase(),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not save budget."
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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/50 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
          <h2 id={titleId} className="font-display text-xl font-bold text-foreground">
            Edit budget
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
          <label htmlFor="budget-total" className={labelClass}>
            Total budget *
          </label>
          <input
            ref={amountInputRef}
            id="budget-total"
            type="number"
            min="0"
            step="0.01"
            required
            value={totalBudget}
            onChange={(e) => {
              setTotalBudget(e.target.value);
              setFieldErrors((prev) => ({ ...prev, totalBudget: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.totalBudget)}
            aria-describedby={
              fieldErrors.totalBudget ? "budget-total-error" : undefined
            }
            className={inputClass}
            disabled={saving}
          />
          {fieldErrors.totalBudget && (
            <p id="budget-total-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.totalBudget}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="budget-currency" className={labelClass}>
            Currency *
          </label>
          <input
            id="budget-currency"
            type="text"
            maxLength={3}
            required
            value={currency}
            onChange={(e) => {
              setCurrency(e.target.value.toUpperCase());
              setFieldErrors((prev) => ({ ...prev, currency: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.currency)}
            aria-describedby={
              fieldErrors.currency ? "budget-currency-error" : undefined
            }
            className={inputClass}
            placeholder="NPR"
            disabled={saving}
          />
          {fieldErrors.currency && (
            <p id="budget-currency-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.currency}
            </p>
          )}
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
            {saving ? "Saving..." : "Save budget"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
