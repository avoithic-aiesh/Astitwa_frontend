"use client";

import { useEffect, useState } from "react";
import PageContainer from "@/components/common/PageContainer";
import LoadingState from "@/components/common/LoadingState";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";
import { getEvent } from "@/lib/events";
import { EventStatus } from "@/lib/types";
import { formatDate, formatDateTime, formatCurrencyNPR } from "@/lib/format";
import StatusBadge from "@/components/events/StatusBadge";

type Event = {
  id: string;
  title: string;
  status: EventStatus;
  venue?: string;
};

type Props = {
  id: string;
};

export default function PlanClient({ id }: Props) {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      if (!active) return;

      try {
        const data = await getEvent(id);
        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load event.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingState message="Loading event..." />;

  if (error || !event) return <EmptyState title="Event Not Found" />;

  return (
      <PageContainer>
        <div className="mx-auto mb-8 max-w-3xl">
          <h1 className="font-serif text-3xl font-bold text-foreground">
            {event.title} - Planning
          </h1>
          <StatusBadge status={event.status} />
          <p className="text-sm text-muted">Planning workspace</p>
        </div>
      </PageContainer>
    
  );
}