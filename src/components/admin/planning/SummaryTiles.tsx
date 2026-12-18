import { formatMoney } from "@/lib/format";
import type { PlanningSummary } from "@/lib/types";

type Props = {
  summary: PlanningSummary;
};

export default function SummaryTiles({ summary }: Props) {
  const { agendaCount, budget, tasks } = summary;

  return (
    <section aria-label="Planning summary">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Agenda items
          </dt>
          <dd className="mt-2 font-display text-3xl font-bold tabular-nums text-foreground">
            {agendaCount}
          </dd>
          <dd className="mt-1 text-sm text-muted">
            {agendaCount === 1 ? "1 scheduled item" : `${agendaCount} scheduled items`}
          </dd>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-xs ${
            budget.overBudget
              ? "border-red-300 bg-red-50/60"
              : "border-border bg-surface"
          }`}
        >
          <dt
            className={`text-xs font-semibold uppercase tracking-wider ${
              budget.overBudget ? "text-red-700" : "text-muted"
            }`}
          >
            Budget used
          </dt>
          <dd
            className={`mt-2 font-display text-3xl font-bold tabular-nums ${
              budget.overBudget ? "text-red-700" : "text-foreground"
            }`}
          >
            {budget.percentUsed}%
          </dd>
          <dd
            className={`mt-1 text-sm ${
              budget.overBudget ? "font-medium text-red-700" : "text-muted"
            }`}
          >
            {formatMoney(budget.totalPaid, budget.currency)} of{" "}
            {formatMoney(budget.totalBudget, budget.currency)}
          </dd>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Tasks completed
          </dt>
          <dd className="mt-2 font-display text-3xl font-bold tabular-nums text-foreground">
            {tasks.percentComplete}%
          </dd>
          <dd className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>
              {tasks.completed} of {tasks.total}
            </span>
            {tasks.overdue > 0 && (
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                {tasks.overdue} overdue
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
