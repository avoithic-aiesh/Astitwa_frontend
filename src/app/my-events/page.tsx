
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useAuth } from "@/Components/auth/AuthContext";
import {
  getMyRegistrations,
  cancelRegistration,
} from "@/lib/events";
import { getAdminEvents, updateEvent } from "@/lib/admin";
import { formatDateTime } from "@/lib/format";

import type { Event, Registration } from "@/lib/types";

import LoadingState from "@/Components/common/LoadingState";
import EmptyState from "@/Components/common/EmptyState";
import PageContainer from "@/Components/common/PageContainer";
import StatusBadge from "@/Components/events/StatusBadge";

export default function MyEventsPage() {
  const { user, loading: authLoading } = useAuth();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [createdEvents, setCreatedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const isAdmin =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  async function loadRegistrations() {
    setError("");

    const data = await getMyRegistrations();
    setRegistrations(data);
  }

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      // schedule so we're not calling setState synchronously in the effect body
      const id = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(id);
    }

    let active = true;

    // Captured outside load() so closures see a non-null user.
    const currentUserId = user.id;
    const currentUserIsAdmin =
      user.role === "ADMIN" || user.role === "SUPER_ADMIN";

    async function load() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyRegistrations();

        if (active) {
          setRegistrations(data);
        }

        // Admins also see the events they organized (including drafts).
        if (active && currentUserIsAdmin) {
          try {
            const all = await getAdminEvents();

            if (active) {
              setCreatedEvents(
                all
                  .filter((event) => event.createdBy === currentUserId)
                  .sort(
                    (a, b) =>
                      new Date(a.startsAt).getTime() -
                      new Date(b.startsAt).getTime()
                  )
              );
            }
          } catch {
            // Non-fatal — the "created by you" section just stays empty.
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your registered events."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  async function handleCancel(registration: Registration) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel your registration for "${registration.event.title}"?`
    );

    if (!confirmed) return;

    setCancellingId(registration.event.id);
    setError("");

    try {
      await cancelRegistration(registration.event.id);
      await loadRegistrations();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel your registration."
      );
    } finally {
      setCancellingId(null);
    }
  }

  async function handlePublish(createdEvent: Event) {
    setPublishingId(createdEvent.id);
    setError("");

    try {
      await updateEvent(createdEvent.id, { status: "PUBLISHED" });

      // Reflect the change locally so the badge flips to Published at once.
      setCreatedEvents((previous) =>
        previous.map((item) =>
          item.id === createdEvent.id
            ? { ...item, status: "PUBLISHED" }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to publish the event."
      );
    } finally {
      setPublishingId(null);
    }
  }

  if (authLoading || loading) {
    return (
      <PageContainer>
        <LoadingState message="Loading your events..." />
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer>
        <div className="py-12 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            My Events
          </h1>

          <p className="mt-3 text-muted">
            Please log in to view your registered events.
          </p>

          <Link
            href="/login?next=%2Fmy-events"
            className="mt-6 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            Log in
          </Link>
        </div>
      </PageContainer>
    );
  }

  const nowTs = new Date(Date.now());

  const upcomingEvents = registrations
    .filter(
      (registration) =>
        new Date(registration.event.endsAt) > nowTs
    )
    .sort(
      (a, b) =>
        new Date(a.event.startsAt).getTime() -
        new Date(b.event.startsAt).getTime()
    );

  const pastEvents = registrations
    .filter(
      (registration) =>
        new Date(registration.event.endsAt) <= nowTs
    )
    .sort(
      (a, b) =>
        new Date(b.event.startsAt).getTime() -
        new Date(a.event.startsAt).getTime()
    );

  function renderRegistration(registration: Registration, isUpcoming: boolean) {
    const event = registration.event;
    const isCancelling = cancellingId === event.id;

    return (
      <article
        key={registration.id}
        className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-sm"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-foreground">
            {event.title}
          </h3>

          <StatusBadge status={event.status} />
        </div>

        <div className="flex flex-1 flex-col gap-3 text-sm text-muted">
          <p>
            <span className="font-medium text-foreground">Venue:</span>{" "}
            {event.venue}
          </p>

          <p>
            <span className="font-medium text-foreground">Starts:</span>{" "}
            {formatDateTime(event.startsAt)}
          </p>

          <p>
            <span className="font-medium text-foreground">Ends:</span>{" "}
            {formatDateTime(event.endsAt)}
          </p>

          <p>
            <span className="font-medium text-foreground">
              Registered on:
            </span>{" "}
            {formatDateTime(registration.registeredAt)}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4">
          <Link
            href={`/events/${event.id}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            View event details →
          </Link>

          {isUpcoming && (
            <button
              type="button"
              onClick={() => handleCancel(registration)}
              disabled={isCancelling}
              className="text-sm font-medium text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCancelling ? "Cancelling..." : "Cancel registration"}
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <PageContainer>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">
          Your Schedule
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-foreground sm:text-4xl">
          My Events
        </h1>

        <p className="mt-2 text-muted">
          View and manage the events you have registered for.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-border bg-rose-soft p-4 text-sm text-primary">
          {error}
        </div>
      )}

      {isAdmin && (
        <section className="mb-12">
          <div className="mb-5">
            <h2 className="font-display text-2xl font-bold text-foreground">
              Events You Created
            </h2>
            <p className="mt-1 text-sm text-muted">
              Events you&apos;ve organized. Drafts are hidden from members
              until you publish them.
            </p>
          </div>

          {createdEvents.length === 0 ? (
            <EmptyState
              title="No events created yet"
              message="Use the + Add Event button in the navbar to create your first event."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {createdEvents.map((event) => (
                <article
                  key={event.id}
                  className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-sm"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-foreground">
                      {event.title}
                    </h3>

                    <StatusBadge status={event.status} />
                  </div>

                  <div className="flex flex-1 flex-col gap-3 text-sm text-muted">
                    <p>
                      <span className="font-medium text-foreground">
                        Venue:
                      </span>{" "}
                      {event.venue}
                    </p>

                    <p>
                      <span className="font-medium text-foreground">
                        Starts:
                      </span>{" "}
                      {formatDateTime(event.startsAt)}
                    </p>

                    <p>
                      <span className="font-medium text-foreground">
                        Ends:
                      </span>{" "}
                      {formatDateTime(event.endsAt)}
                    </p>

                    <p>
                      <span className="font-medium text-foreground">
                        Registered:
                      </span>{" "}
                      {event.registeredCount ?? 0} / {event.capacity}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4">
                    {event.status === "DRAFT" && (
                      <button
                        type="button"
                        onClick={() => handlePublish(event)}
                        disabled={publishingId === event.id}
                        className="cursor-pointer rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {publishingId === event.id
                          ? "Publishing..."
                          : "Publish"}
                      </button>
                    )}

                    <Link
                      href={`/events/${event.id}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      View details →
                    </Link>

                    <Link
                      href={`/admin/events/${event.id}/edit`}
                      className="text-sm font-medium text-secondary hover:underline"
                    >
                      Edit →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="mb-12">
        <div className="mb-5">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Upcoming Events
          </h2>
          <p className="mt-1 text-sm text-muted">
            Events that have not ended yet.
          </p>
        </div>

        {upcomingEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            message="You don't have any upcoming registered events. Browse events to find something interesting."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((registration) =>
              renderRegistration(registration, true)
            )}
          </div>
        )}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-2xl font-bold text-foreground">
            Past Events
          </h2>
          <p className="mt-1 text-sm text-muted">
            Events that have already ended.
          </p>
        </div>

        {pastEvents.length === 0 ? (
          <EmptyState
            title="No past events"
            message="Your completed events will appear here."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pastEvents.map((registration) =>
              renderRegistration(registration, false)
            )}
          </div>
        )}
      </section>

      <div className="mt-8">
        <Link
          href="/events"
          className="text-sm font-medium text-primary hover:underline"
        >
          Browse all events →
        </Link>
      </div>
    </PageContainer>
  );
}
