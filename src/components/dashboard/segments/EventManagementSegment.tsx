"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDaysIcon,
  MapPinIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
} from "@/components/dashboard/icons/AdminIcons";
import StatusBadge from "@/components/events/StatusBadge";
import { ParticipantManagementSegment } from "@/components/dashboard/segments/ParticipantManagementSegment";
import { getAdminEvents, publishEvent } from "@/lib/admin";
import { useAuth } from "@/components/auth/AuthContext";
import { canPublishEvents } from "@/lib/roles";
import type { Event as AdminEvent } from "@/lib/types";

interface EventManagementSegmentProps {
  subpath?: string;
}

function formatEventDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date TBD";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatEventTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "--";

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function EventManagementSegment({
  subpath = "",
}: EventManagementSegmentProps) {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const { user } = useAuth();
  // Unverified organizations keep drafts; the banner above explains why.
  const canPublish = canPublishEvents(user);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await getAdminEvents();
      setEvents(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load events."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  async function handlePublish(id: string) {
    setPublishingId(id);
    setLoadError("");

    try {
      await publishEvent(id);
      await loadEvents();
      showToast("Event published successfully!");
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not publish the event."
      );
    } finally {
      setPublishingId(null);
    }
  }

  const filteredEvents = events.filter((event) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return true;

    return (
      event.title.toLowerCase().includes(query) ||
      event.venue.toLowerCase().includes(query) ||
      (event.description ?? "").toLowerCase().includes(query)
    );
  });

  const activeTab = subpath.includes("registrations") ? "registrations" : "all";

  if (activeTab === "registrations") {
    return <ParticipantManagementSegment />;
  }

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl animate-in slide-in-from-bottom-3">
          <CheckCircle2Icon size={18} className="text-[#F5D7B9]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Segment Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Event Management
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Create and schedule cultural events, coordinate ticketing, monitor attendee registrations, and analyze turnouts.
          </p>
        </div>
      </div>

      {/* All Events From Backend */}
      {activeTab === "all" && (
        <>
          <h2 className="font-serif text-lg font-bold text-[#702832]">
            My Events
          </h2>

          <div className="rounded-xl border border-[#E8E1D7] bg-white p-4 shadow-xs">
            <input
              type="text"
              placeholder="Search by event title, venue, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-4 py-2.5 text-xs sm:text-sm text-[#292524] focus:outline-none focus:ring-2 focus:ring-[#B69252]"
            />
          </div>

          {loading && (
            <div className="rounded-2xl border border-[#E8E1D7] bg-white p-8 text-center text-sm text-[#78716C] shadow-xs">
              Loading events...
            </div>
          )}

          {!loading && loadError && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 shadow-xs"
            >
              {loadError}
            </div>
          )}

          {!loading && !loadError && filteredEvents.length === 0 && (
            <div className="rounded-2xl border border-[#E8E1D7] bg-white p-8 text-center shadow-xs">
              <h3 className="font-serif text-lg font-bold text-[#702832]">
                No events found
              </h3>
              <p className="mt-1 text-xs text-[#78716C]">
                Create an event to see it listed here.
              </p>
            </div>
          )}

          {!loading && !loadError && filteredEvents.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredEvents.map((event) => {
                return (
                  <div
                    key={event.id}
                    className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs transition-all hover:border-[#B69252]"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-0.5 text-xs font-bold text-[#702832]">
                        {formatEventDate(event.startsAt)}
                      </span>
                      <StatusBadge status={event.status} />
                    </div>

                    <h3 className="font-serif text-lg font-bold text-[#292524]">
                      {event.title}
                    </h3>

                    {event.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#78716C]">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-3 space-y-1.5 text-xs text-[#78716C]">
                      <p className="flex items-center gap-1.5">
                        <CalendarDaysIcon size={14} className="text-[#B69252]" />
                        {formatEventTime(event.startsAt)} –{" "}
                        {formatEventTime(event.endsAt)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPinIcon size={14} className="text-[#B69252]" />
                        {event.venue}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E1D7]/70 pt-3">
                      <span className="text-xs font-medium text-[#78716C]">
                        {typeof event.registeredCount === "number"
                          ? `${event.registeredCount} / ${event.capacity} registered`
                          : `Capacity: ${event.capacity}`}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">
                        {event.status === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() => handlePublish(event.id)}
                            disabled={!canPublish || publishingId === event.id}
                            title={canPublish ? undefined : "Available once your organization is verified"}
                            className="rounded-lg bg-[#702832] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5C1E26] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {publishingId === event.id
                              ? "Publishing..."
                              : "Publish"}
                          </button>
                        )}

                        <Link
                          href={`/admin/post-scheduling?eventId=${encodeURIComponent(
                            event.id
                          )}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-1 text-xs font-semibold text-[#8c6a22] transition hover:border-[#B69252]"
                        >
                          Promote
                        </Link>

                        <Link
                          href={`/admin/events/${event.id}/registrations`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-1 text-xs font-semibold text-[#702832] transition hover:border-[#B69252]"
                        >
                          Guests & Check-In
                        </Link>

                        <Link
                          href={`/admin/events/${event.id}/plan`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#702832] hover:text-[#B69252]"
                        >
                          Plan <CalendarDaysIcon size={14} />
                        </Link>

                        <Link
                          href={`/admin/events/${event.id}/edit`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#702832] hover:text-[#B69252]"
                        >
                          Edit Event <ChevronRightIcon size={14} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
