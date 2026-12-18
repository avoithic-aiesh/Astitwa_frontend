"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import AgendaPanel from "@/components/admin/planning/AgendaPanel";
import BudgetPanel from "@/components/admin/planning/BudgetPanel";
import TaskBoard from "@/components/admin/planning/TaskBoard";
import { formatMoney } from "@/lib/format";
import type { PlanningSummary } from "@/lib/types";

type TabId = "overview" | "agenda" | "budget" | "tasks";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "agenda", label: "Agenda" },
  { id: "budget", label: "Budget" },
  { id: "tasks", label: "Tasks" },
];

type Props = {
  eventId: string;
  eventStartsAt: string;
  eventEndsAt: string;
  readOnly: boolean;
  summary: PlanningSummary;
  onChanged: () => void | Promise<void>;
};

export default function PlanningTabs({
  eventId,
  eventStartsAt,
  eventEndsAt,
  readOnly,
  summary,
  onChanged,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [mountedTabs, setMountedTabs] = useState<Set<TabId>>(
    () => new Set<TabId>(["overview"])
  );
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    overview: null,
    agenda: null,
    budget: null,
    tasks: null,
  });

  function selectTab(tabId: TabId, focusTab = false) {
    setActiveTab(tabId);
    setMountedTabs((prev) => {
      if (prev.has(tabId)) return prev;
      const next = new Set(prev);
      next.add(tabId);
      return next;
    });
    if (focusTab) {
      tabRefs.current[tabId]?.focus();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      selectTab(TABS[nextIndex].id, true);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-surface shadow-xs">
      <div
        role="tablist"
        aria-label="Event planning sections"
        className="flex flex-wrap gap-1 border-b border-border px-4 pt-3 sm:px-6"
      >
        {TABS.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`min-h-11 cursor-pointer border-b-2 px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isSelected
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="p-5 sm:p-6">
        <div
          id="panel-overview"
          role="tabpanel"
          aria-labelledby="tab-overview"
          tabIndex={0}
          hidden={activeTab !== "overview"}
          className="space-y-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <h2 className="font-display text-xl font-bold text-foreground">
            Planning Overview
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            This event currently has{" "}
            <span className="font-semibold text-foreground">
              {summary.agendaCount}
            </span>{" "}
            agenda {summary.agendaCount === 1 ? "item" : "items"},{" "}
            <span className="font-semibold text-foreground">
              {formatMoney(summary.budget.totalPaid, summary.budget.currency)}
            </span>{" "}
            paid and{" "}
            <span className="font-semibold text-foreground">
              {formatMoney(summary.budget.totalPlanned, summary.budget.currency)}
            </span>{" "}
            planned out of a{" "}
            <span className="font-semibold text-foreground">
              {formatMoney(summary.budget.totalBudget, summary.budget.currency)}
            </span>{" "}
            budget (remaining:{" "}
            <span className="font-semibold text-foreground">
              {formatMoney(summary.budget.remaining, summary.budget.currency)}
            </span>
            ), and{" "}
            <span className="font-semibold text-foreground">
              {summary.tasks.completed}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">
              {summary.tasks.total}
            </span>{" "}
            tasks completed
            {summary.tasks.overdue > 0
              ? ` (${summary.tasks.overdue} overdue)`
              : ""}
            .
          </p>
          {readOnly && (
            <p className="text-xs font-medium text-muted">
              Editing is disabled while this event is cancelled.
            </p>
          )}
        </div>

        {mountedTabs.has("agenda") && (
          <div
            id="panel-agenda"
            role="tabpanel"
            aria-labelledby="tab-agenda"
            tabIndex={0}
            hidden={activeTab !== "agenda"}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <AgendaPanel
              eventId={eventId}
              eventStartsAt={eventStartsAt}
              eventEndsAt={eventEndsAt}
              readOnly={readOnly}
              onChanged={onChanged}
            />
          </div>
        )}

        {mountedTabs.has("budget") && (
          <div
            id="panel-budget"
            role="tabpanel"
            aria-labelledby="tab-budget"
            tabIndex={0}
            hidden={activeTab !== "budget"}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <BudgetPanel
              eventId={eventId}
              readOnly={readOnly}
              onChanged={onChanged}
            />
          </div>
        )}

        {mountedTabs.has("tasks") && (
          <div
            id="panel-tasks"
            role="tabpanel"
            aria-labelledby="tab-tasks"
            tabIndex={0}
            hidden={activeTab !== "tasks"}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <TaskBoard
              eventId={eventId}
              readOnly={readOnly}
              onChanged={onChanged}
            />
          </div>
        )}
      </div>
    </section>
  );
}
