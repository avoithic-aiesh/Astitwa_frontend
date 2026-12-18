import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import StatusBadge from "@/components/events/StatusBadge";
import { formatDate, formatDateTime, formatTimeRange } from "@/lib/format";
import type { Event } from "@/lib/types";

type Props = {
  event: Event;
};

function formatEventRange(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  if (sameDay) {
    return `${formatDate(startsAt)} · ${formatTimeRange(startsAt, endsAt)}`;
  }
  return `${formatDateTime(startsAt)} – ${formatDateTime(endsAt)}`;
}

export default function PlanningHeader({ event }: Props) {
  return (
    <header className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
      <Link
        href="/admin/events"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back to Events</span>
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {event.title}
        </h1>
        <StatusBadge status={event.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
        <p className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{formatEventRange(event.startsAt, event.endsAt)}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{event.venue}</span>
        </p>
      </div>
    </header>
  );
}
