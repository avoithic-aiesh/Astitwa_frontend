"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import PageContainer from "@/components/common/PageContainer";
import PlanningHeader from "@/components/admin/planning/PlanningHeader";
import PlanningTabs from "@/components/admin/planning/PlanningTabs";
import SummaryTiles from "@/components/admin/planning/SummaryTiles";
import { getEvent } from "@/lib/events";
import { getPlanningSummary } from "@/lib/tasks";
import type { Event, PlanningSummary } from "@/lib/types";

type Props = {
  id: string;
};

export default function PlanClient({ id }: Props) {
  const [event, setEvent] = useState<Event | null>(null);
  const [summary, setSummary] = useState<PlanningSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    setSummaryError("");

    try {
      const [eventData, summaryData] = await Promise.all([
        getEvent(id),
        getPlanningSummary(id),
      ]);
      setEvent(eventData);
      setSummary(summaryData);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load planning workspace.";
      if (/not found/i.test(message)) {
        setNotFound(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  const reloadSummary = useCallback(async () => {
    setSummaryError("");
    try {
      const summaryData = await getPlanningSummary(id);
      setSummary(summaryData);
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Unable to refresh planning summary."
      );
    }
  }, [id]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  if (loading) {
    return (
      <PageContainer>
        <LoadingState message="Loading planning workspace..." />
      </PageContainer>
    );
  }

  if (notFound || (!error && (!event || !summary))) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-2xl space-y-4">
          <EmptyState
            title="Event not found"
            message="This event could not be found. It may have been deleted or the link is invalid."
          />
          <div className="text-center">
            <Link
              href="/admin/events"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Back to Events
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (error || !event || !summary) {
    return (
      <PageContainer>
        <ErrorState message={error} onRetry={loadWorkspace} />
      </PageContainer>
    );
  }

  const readOnly = event.status === "CANCELLED";

  return (
    <PageContainer className="space-y-6">
      <PlanningHeader event={event} />

      {readOnly && (
        <div
          role="status"
          className="rounded-2xl border border-rose-border bg-rose-soft px-5 py-3.5 text-sm font-medium text-primary"
        >
          This event is cancelled. Planning is read-only.
        </div>
      )}

      {summaryError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-700"
        >
          {summaryError}
        </div>
      )}

      <SummaryTiles summary={summary} />

      <PlanningTabs
        eventId={event.id}
        eventStartsAt={event.startsAt}
        eventEndsAt={event.endsAt}
        readOnly={readOnly}
        summary={summary}
        onChanged={reloadSummary}
      />
    </PageContainer>
  );
}
