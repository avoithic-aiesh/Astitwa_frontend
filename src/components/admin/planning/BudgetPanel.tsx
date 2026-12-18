"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import BudgetForm from "@/components/admin/planning/BudgetForm";
import ExpenseForm from "@/components/admin/planning/ExpenseForm";
import { getBudget, updateExpense, voidExpense } from "@/lib/budget";
import { formatDate, formatMoney } from "@/lib/format";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  type Budget,
  type BudgetSummary,
  type Expense,
  type ExpenseCategory,
} from "@/lib/types";

type Props = {
  eventId: string;
  readOnly: boolean;
  onChanged: () => void | Promise<void>;
};

export default function BudgetPanel({ eventId, readOnly, onChanged }: Props) {
  const [budget, setBudget] = useState<Budget | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [budgetFormOpen, setBudgetFormOpen] = useState(false);
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showVoided, setShowVoided] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [voidingExpense, setVoidingExpense] = useState<Expense | null>(null);
  const [voidError, setVoidError] = useState("");
  const [voiding, setVoiding] = useState(false);

  const voidDialogRef = useRef<HTMLDialogElement>(null);
  const cancelVoidRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const voidTitleId = useId();

  const loadBudget = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getBudget(eventId);
      setBudget(data.budget);
      setExpenses(data.expenses ?? []);
      setSummary(data.summary);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load event budget."
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadBudget();
  }, [loadBudget]);

  useEffect(() => {
    const dialog = voidDialogRef.current;
    if (!dialog) return;

    if (voidingExpense) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setVoidError("");
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        cancelVoidRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [voidingExpense]);

  async function refreshAll() {
    await loadBudget();
    await onChanged();
  }

  async function handleToggleStatus(expense: Expense) {
    if (readOnly || togglingId || expense.status === "VOID") return;
    setActionError("");
    setTogglingId(expense.id);
    const nextStatus = expense.status === "PAID" ? "PLANNED" : "PAID";

    try {
      await updateExpense(eventId, expense.id, { status: nextStatus });
      await refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update expense status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmVoid() {
    if (!voidingExpense || voiding) return;
    setVoiding(true);
    setVoidError("");

    try {
      await voidExpense(eventId, voidingExpense.id);
      setVoidingExpense(null);
      await refreshAll();
    } catch (err) {
      setVoidError(
        err instanceof Error ? err.message : "Could not void expense."
      );
    } finally {
      setVoiding(false);
    }
  }

  if (loading) {
    return <LoadingState message="Loading budget..." />;
  }

  if (error || !budget || !summary) {
    return (
      <ErrorState
        message={error || "Unable to load event budget."}
        onRetry={loadBudget}
      />
    );
  }

  const currency = budget.currency || summary.currency || "NPR";
  const hasBudgetSet = budget.updatedAt !== null || budget.totalBudget > 0;
  const barPercent = Math.min(Math.max(summary.percentUsed, 0), 100);
  const visibleExpenses = showVoided
    ? expenses
    : expenses.filter((expense) => expense.status !== "VOID");

  return (
    <div className="space-y-8">
      {/* Budget Summary Section */}
      <section aria-label="Budget summary" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">
              Budget Overview
            </h2>
            <p className="text-sm text-muted">
              Track total budget, paid expenses, and planned spending.
            </p>
          </div>

          {!readOnly && (
            <button
              type="button"
              onClick={() => setBudgetFormOpen(true)}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-primary/40 bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Edit budget
            </button>
          )}
        </div>

        {!hasBudgetSet && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-border bg-rose-soft px-4 py-3.5 text-sm text-primary">
            <p>
              No budget has been set yet.{" "}
              {!readOnly && "Set a total budget to track spending limits."}
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setBudgetFormOpen(true)}
                className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Set budget
              </button>
            )}
          </div>
        )}

        {summary.overBudget && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700"
          >
            Spending is over budget
          </div>
        )}

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
              Total budget
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tabular-nums text-foreground">
              {formatMoney(summary.totalBudget, currency)}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
              Paid
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tabular-nums text-foreground">
              {formatMoney(summary.totalPaid, currency)}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
              Planned
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tabular-nums text-foreground">
              {formatMoney(summary.totalPlanned, currency)}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
              Remaining
            </dt>
            <dd
              className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
                summary.overBudget ? "text-red-700" : "text-foreground"
              }`}
            >
              {formatMoney(summary.remaining, currency)}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 rounded-2xl border border-border bg-background/40 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">Budget used</span>
            <span
              className={`font-semibold tabular-nums ${
                summary.overBudget ? "text-red-700" : "text-foreground"
              }`}
            >
              {summary.percentUsed}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={barPercent}
            aria-label="Budget used"
            className="h-3 w-full overflow-hidden rounded-full bg-border"
          >
            <div
              className={`h-full rounded-full transition-all ${
                summary.overBudget ? "bg-red-700" : "bg-primary"
              }`}
              style={{ width: `${barPercent}%` }}
            />
          </div>
        </div>

        {summary.byCategory.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
              By category
            </h3>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-background/40">
              {summary.byCategory.map((row) => (
                <li
                  key={row.category}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {EXPENSE_CATEGORY_LABELS[row.category as ExpenseCategory] ??
                      row.category}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 tabular-nums text-muted">
                    <span>
                      Paid:{" "}
                      <strong className="font-semibold text-foreground">
                        {formatMoney(row.paid, currency)}
                      </strong>
                    </span>
                    <span>
                      Planned:{" "}
                      <strong className="font-semibold text-foreground">
                        {formatMoney(row.planned, currency)}
                      </strong>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Expenses Section */}
      <section aria-label="Expenses" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">
              Expenses
            </h2>
            <p className="text-sm text-muted">
              Record planned and paid costs. Voided items stay in history but
              are excluded from totals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={showVoided}
                onChange={(e) => setShowVoided(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>Show voided expenses</span>
            </label>

            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setExpenseFormOpen(true);
                }}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Add expense</span>
              </button>
            )}
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {actionError}
          </div>
        )}

        {expenses.length === 0 ? (
          <EmptyState
            title="No expenses yet"
            message={
              readOnly
                ? "No expenses were recorded for this event."
                : "Add your first expense to begin tracking event costs."
            }
          />
        ) : visibleExpenses.length === 0 ? (
          <EmptyState
            title="No active expenses"
            message="All recorded expenses are voided. Check 'Show voided expenses' above to view them."
          />
        ) : (
          <div
            tabIndex={0}
            aria-label="Event expenses table"
            className="overflow-x-auto rounded-2xl border border-border bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">
                Event expenses with date, category, description, vendor, amount,
                status, and actions
              </caption>
              <thead className="border-b border-border bg-background text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3.5">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Description
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Vendor
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleExpenses.map((expense) => {
                  const isVoid = expense.status === "VOID";
                  const isToggling = togglingId === expense.id;
                  const rowTextClass = isVoid
                    ? "line-through text-muted"
                    : "text-foreground";

                  return (
                    <tr key={expense.id} className="hover:bg-background/40">
                      <td className={`whitespace-nowrap px-4 py-3.5 ${rowTextClass}`}>
                        {formatDate(expense.expenseDate)}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3.5 ${rowTextClass}`}>
                        {EXPENSE_CATEGORY_LABELS[expense.category] ??
                          expense.category}
                      </td>
                      <td className={`px-4 py-3.5 font-medium ${rowTextClass}`}>
                        {expense.description}
                      </td>
                      <td className={`px-4 py-3.5 text-muted ${isVoid ? "line-through" : ""}`}>
                        {expense.vendor || "—"}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums ${rowTextClass}`}
                      >
                        {formatMoney(expense.amount, currency)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            expense.status === "PAID"
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                              : expense.status === "VOID"
                              ? "border border-border bg-background text-muted"
                              : "border border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          {EXPENSE_STATUS_LABELS[expense.status] ??
                            expense.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {readOnly || isVoid ? (
                          <span className="text-xs text-muted">—</span>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExpense(expense);
                                setExpenseFormOpen(true);
                              }}
                              className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(expense)}
                              disabled={isToggling}
                              className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:bg-rose-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
                            >
                              {isToggling
                                ? "Updating..."
                                : expense.status === "PAID"
                                ? "Mark planned"
                                : "Mark paid"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setVoidingExpense(expense)}
                              className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-red-200 bg-surface px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              Void
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BudgetForm
        open={budgetFormOpen}
        eventId={eventId}
        budget={budget}
        onClose={() => setBudgetFormOpen(false)}
        onSaved={refreshAll}
      />

      <ExpenseForm
        open={expenseFormOpen}
        eventId={eventId}
        expense={editingExpense}
        onClose={() => {
          setExpenseFormOpen(false);
          setEditingExpense(null);
        }}
        onSaved={refreshAll}
      />

      <dialog
        ref={voidDialogRef}
        aria-labelledby={voidTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!voiding) setVoidingExpense(null);
        }}
        onClose={() => {
          if (voidingExpense && !voiding) setVoidingExpense(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/50 backdrop:backdrop-blur-xs"
      >
        <div className="space-y-4 p-5 sm:p-6">
          <h2 id={voidTitleId} className="font-display text-xl font-bold text-foreground">
            Void this expense? It will be excluded from totals.
          </h2>
          {voidingExpense && (
            <p className="text-sm text-muted">
              &ldquo;{voidingExpense.description}&rdquo; (
              {formatMoney(voidingExpense.amount, currency)}) will remain visible
              when voided expenses are shown.
            </p>
          )}
          {voidError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {voidError}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              ref={cancelVoidRef}
              type="button"
              onClick={() => setVoidingExpense(null)}
              disabled={voiding}
              className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmVoid}
              disabled={voiding}
              className="min-h-11 cursor-pointer rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {voiding ? "Voiding..." : "Void expense"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
