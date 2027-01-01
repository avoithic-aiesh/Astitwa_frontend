"use client";

import Link from "next/link";
import { CalendarDays, MapPin, Plus, Users } from "lucide-react";
import StatusBadge from "@/components/events/StatusBadge";
import { ChevronRightIcon } from "@/components/dashboard/icons/AdminIcons";
import type { Event } from "@/lib/types";

export interface EventParticipantSummary {
  totalGuests: number;
  confirmed: number;
  checkedIn: number;
  vipCount: number;
}

interface UpcomingEventsSectionProps {
  events: Event[];
  participantStats: Record<string, EventParticipantSummary>;
  isPreviewFallback?: boolean;
}

function formatEventDateTime(startsAt: string): string {
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return "Date TBD";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function UpcomingEventsSection({
  events,
  participantStats,
  isPreviewFallback = false,
}: UpcomingEventsSectionProps) {
  const orderedEvents = [...events].sort((a, b) => {
    const da = new Date(a.startsAt).getTime();
    const db = new Date(b.startsAt).getTime();
    if (Number.isNaN(da) || Number.isNaN(db)) return 0;
    return da - db;
  });

  const visibleEvents = orderedEvents.slice(0, 4);

  return (
    <div className="flex flex-col rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-7 shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl font-bold text-[#702832]">
              Upcoming &amp; Active Events
            </h2>
            {isPreviewFallback && (
              <span className="rounded-full border border-[#B69252]/40 bg-[#F8F5EE] px-2.5 py-0.5 text-[10px] font-bold text-[#702832]">
                Local Preview Events
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Schedule, registration fill progress, and gate check-in readiness per event.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#702832] transition-colors hover:text-[#B69252]"
          >
            View All Events <ChevronRightIcon size={14} />
          </Link>
          <Link
            href="/admin/events/create"
            className="inline-flex items-center gap-1 rounded-xl bg-[#702832] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5C1E26]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Event
          </Link>
        </div>
      </div>

      {/* Events List */}
      {visibleEvents.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/50 p-8 text-center">
          <p className="font-serif text-base font-bold text-[#702832]">
            No events created yet. Create your first event to get started.
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            Create your first event to track registrations, guest lists, and promotional content.
          </p>
          <Link
            href="/admin/events/create"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Event
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleEvents.map((ev) => {
            const pStats = participantStats[ev.id];
            const registered = Math.max(
              ev.registeredCount ?? 0,
              pStats?.totalGuests ?? 0
            );
            const capacity = Math.max(ev.capacity || 0, 1);
            const pct = Math.min(100, Math.round((registered / capacity) * 100));

            return (
              <div
                key={ev.id}
                className="flex flex-col justify-between rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/35 p-5 transition hover:border-[#B69252]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {ev.category && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#B69252]">
                          {ev.category}
                        </span>
                      )}
                      <h3 className="font-serif text-base font-bold text-[#292524] line-clamp-1">
                        {ev.title}
                      </h3>
                    </div>
                    <StatusBadge status={ev.status} />
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[#78716C]">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#B69252]" />
                      <span>{formatEventDateTime(ev.startsAt)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#702832]" />
                      <span className="truncate">{ev.venue}</span>
                    </p>
                  </div>
                </div>

                {/* Capacity & Check-In Bar */}
                <div className="mt-4 border-t border-[#E8E1D7] pt-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#292524]">
                      <Users className="h-3.5 w-3.5 text-[#702832]" />
                      {registered} / {ev.capacity} Registered
                    </span>
                    <span className="font-semibold text-[#702832]">{pct}% full</span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8E1D7]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#702832] to-[#B69252] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78716C]">
                    <span>
                      {pStats
                        ? `${pStats.checkedIn} checked in · ${pStats.vipCount} VIP`
                        : "Guest check-in ready"}
                    </span>
                    <Link
                      href={`/admin/participants?eventId=${encodeURIComponent(ev.id)}`}
                      className="font-semibold text-[#702832] hover:underline"
                    >
                      Manage Guests →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
