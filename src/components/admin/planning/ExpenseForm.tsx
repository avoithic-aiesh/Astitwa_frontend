"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createExpense, updateExpense } from "@/lib/budget";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
  type ExpenseStatus,
} from "@/lib/types";

type Props = {
  open: boolean;
  eventId: string;
  expense: Expense | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

type FormValues = {
  category: ExpenseCategory;
  description: string;
  vendor: string;
  amount: string;
  expenseDate: string;
  status: "PLANNED" | "PAID";
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

function getTodayLocalDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function buildInitialValues(expense: Expense | null): FormValues {
  if (expense) {
    const editableStatus: "PLANNED" | "PAID" =
      expense.status === "PAID" ? "PAID" : "PLANNED";
    return {
      category: expense.category,
      description: expense.description,
      vendor: expense.vendor ?? "",
      amount: String(expense.amount),
      expenseDate: expense.expenseDate.slice(0, 10),
      status: editableStatus,
    };
  }
  return {
    category: "VENUE",
    description: "",
    vendor: "",
    amount: "",
    expenseDate: getTodayLocalDate(),
    status: "PLANNED",
  };
}

export default function ExpenseForm({
  open,
  eventId,
  expense,
  onClose,
  onSaved,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const categorySelectRef = useRef<HTMLSelectElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [values, setValues] = useState<FormValues>(() =>
    buildInitialValues(expense)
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
      setValues(buildInitialValues(expense));
      setFieldErrors({});
      setServerError("");

      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        categorySelectRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open, expense]);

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
    const trimmedDescription = values.description.trim();

    if (!trimmedDescription) {
      next.description = "Description is required.";
    } else if (trimmedDescription.length > 200) {
      next.description = "Description must be 200 characters or fewer.";
    }

    if (values.vendor.trim().length > 120) {
      next.vendor = "Vendor must be 120 characters or fewer.";
    }

    const trimmedAmount = values.amount.trim();
    const amountNumber = Number(trimmedAmount);
    if (
      !trimmedAmount ||
      !/^\d+(\.\d{1,2})?$/.test(trimmedAmount) ||
      !Number.isFinite(amountNumber) ||
      amountNumber <= 0
    ) {
      next.amount = "Enter a positive amount with at most 2 decimals.";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.expenseDate)) {
      next.expenseDate = "Enter a valid date.";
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

    const payload: ExpenseInput = {
      category: values.category,
      description: values.description.trim(),
      vendor: values.vendor.trim() || null,
      amount: Number(values.amount.trim()),
      expenseDate: values.expenseDate,
      status: values.status as ExpenseStatus,
    };

    setSaving(true);
    try {
      if (expense) {
        await updateExpense(eventId, expense.id, payload);
      } else {
        await createExpense(eventId, payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not save expense."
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
            {expense ? "Edit expense" : "Add expense"}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="expense-category" className={labelClass}>
              Category *
            </label>
            <select
              ref={categorySelectRef}
              id="expense-category"
              value={values.category}
              onChange={(e) =>
                handleFieldChange("category", e.target.value as ExpenseCategory)
              }
              className={inputClass}
              disabled={saving}
            >
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {EXPENSE_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="expense-status" className={labelClass}>
              Status
            </label>
            <select
              id="expense-status"
              value={values.status}
              onChange={(e) =>
                handleFieldChange(
                  "status",
                  e.target.value as "PLANNED" | "PAID"
                )
              }
              className={inputClass}
              disabled={saving}
            >
              <option value="PLANNED">{EXPENSE_STATUS_LABELS.PLANNED}</option>
              <option value="PAID">{EXPENSE_STATUS_LABELS.PAID}</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="expense-description" className={labelClass}>
            Description *
          </label>
          <input
            id="expense-description"
            type="text"
            maxLength={200}
            required
            value={values.description}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "expense-description-error" : undefined
            }
            className={inputClass}
            placeholder="Sound system rental"
            disabled={saving}
          />
          {fieldErrors.description && (
            <p id="expense-description-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="expense-amount" className={labelClass}>
              Amount *
            </label>
            <input
              id="expense-amount"
              type="text"
              inputMode="decimal"
              required
              value={values.amount}
              onChange={(e) => handleFieldChange("amount", e.target.value)}
              aria-invalid={Boolean(fieldErrors.amount)}
              aria-describedby={
                fieldErrors.amount ? "expense-amount-error" : undefined
              }
              className={inputClass}
              placeholder="0.00"
              disabled={saving}
            />
            {fieldErrors.amount && (
              <p id="expense-amount-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.amount}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="expense-date" className={labelClass}>
              Date *
            </label>
            <input
              id="expense-date"
              type="date"
              required
              value={values.expenseDate}
              onChange={(e) => handleFieldChange("expenseDate", e.target.value)}
              aria-invalid={Boolean(fieldErrors.expenseDate)}
              aria-describedby={
                fieldErrors.expenseDate ? "expense-date-error" : undefined
              }
              className={inputClass}
              disabled={saving}
            />
            {fieldErrors.expenseDate && (
              <p id="expense-date-error" className="mt-1 text-xs text-red-700">
                {fieldErrors.expenseDate}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="expense-vendor" className={labelClass}>
            Vendor
          </label>
          <input
            id="expense-vendor"
            type="text"
            maxLength={120}
            value={values.vendor}
            onChange={(e) => handleFieldChange("vendor", e.target.value)}
            aria-invalid={Boolean(fieldErrors.vendor)}
            aria-describedby={
              fieldErrors.vendor ? "expense-vendor-error" : undefined
            }
            className={inputClass}
            placeholder="Optional"
            disabled={saving}
          />
          {fieldErrors.vendor && (
            <p id="expense-vendor-error" className="mt-1 text-xs text-red-700">
              {fieldErrors.vendor}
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
            {saving ? "Saving..." : expense ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
