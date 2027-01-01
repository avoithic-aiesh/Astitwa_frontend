"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthContext";
import EventMarquee from "@/components/events/EventMarquee";
import LoadingState from "@/components/common/LoadingState";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";

import { getEvents } from "@/lib/events";
import { isUpcoming } from "@/lib/format";
import { isOrganizationAdmin, isSuperAdmin } from "@/lib/roles";
import type { Event } from "@/lib/types";

export default function Home() {
  const { user, loading: authLoading } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchUpcomingEvents = useCallback(async () => {
    const data = await getEvents();

    return data
      .filter(
        (event) =>
          event.status === "PUBLISHED" && isUpcoming(event.startsAt)
      )
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
      )
      .slice(0, 8);
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setEvents(await fetchUpcomingEvents());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load upcoming events."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchUpcomingEvents]);

  useEffect(() => {
    let active = true;

    fetchUpcomingEvents()
      .then((upcomingEvents) => {
        if (active) setEvents(upcomingEvents);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load upcoming events."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchUpcomingEvents]);

  const isAdmin = isOrganizationAdmin(user);
  const isPlatformAdmin = isSuperAdmin(user);

  const heroButton =
    "inline-flex min-h-12 items-center rounded-lg bg-primary px-8 text-sm font-semibold text-white transition-colors hover:bg-primary-hover";

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden bg-burgundy-deep px-6 pb-20 pt-28 text-center text-[#FAF6EE]">
        <Image
          src="/images/hero-festival.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-primary/80" />

        <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center gap-5">
          <p className="font-display text-sm font-bold uppercase tracking-[0.4em] text-soft-white/80">
            Eventra
          </p>

          <h1 className="font-display m-0 text-4xl font-black leading-tight text-soft-white sm:text-6xl">
            Find your next event
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#E8D6D9] sm:text-lg">
            Discover cultural gatherings, concerts, workshops and community
            events around you, and register in seconds.
          </p>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            {authLoading ? null : !user ? (
              <>
                <Link href="/signup" className={heroButton}>
                  Get Started
                </Link>
                <Link
                  href="/events"
                  className="inline-flex min-h-12 items-center rounded-lg border border-soft-white/70 px-8 text-sm font-semibold text-soft-white transition-colors hover:bg-soft-white/10"
                >
                  Browse Events
                </Link>
              </>
            ) : isAdmin ? (
              <Link href="/admin" className={heroButton}>
                Admin Dashboard
              </Link>
            ) : isPlatformAdmin ? (
              <Link href="/platform" className={heroButton}>
                Platform Console
              </Link>
            ) : null}
          </div>
        </div>

      </section>

      {/* Upcoming Events */}
      <section
        id="upcoming"
        className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-text">
              Explore
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-foreground sm:text-4xl">
              Upcoming Events
            </h2>
            <p className="mt-2 text-muted">
              Find an event that inspires you and be part of it.
            </p>
          </div>

          <Link
            href="/events"
            className="inline-flex min-h-11 items-center rounded-lg border border-primary/40 px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
          >
            View All Events
          </Link>
        </div>

        {loading ? (
          <LoadingState message="Loading upcoming events..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadEvents} />
        ) : events.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            message="There are no upcoming published events right now. Please check back later."
          />
        ) : (
          <EventMarquee events={events} />
        )}
      </section>

      {/* Audiences */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-8">
            <span className="rounded-md bg-rose-tint px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Community
            </span>
            <h3 className="font-display text-2xl font-bold text-foreground">
              For attendees
            </h3>
            <p className="leading-relaxed text-muted">
              Browse upcoming events, reserve your seat in seconds, and keep
              track of everything you have joined.
            </p>
            <Link
              href={user ? "/my-events" : "/signup"}
              className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {user ? "My Events" : "Get Started"}
            </Link>
          </div>

          <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-8">
            <span className="rounded-md bg-rose-tint px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Hosts &amp; Teams
            </span>
            <h3 className="font-display text-2xl font-bold text-foreground">
              For organizers
            </h3>
            <p className="leading-relaxed text-muted">
              Publish events, manage participant registrations, and keep track
              of attendance with ease.
            </p>
            <Link
              href={isAdmin ? "/admin" : "/login?next=%2Fadmin"}
              className="mt-2 inline-flex min-h-11 items-center rounded-lg border border-primary/40 px-6 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
            >
              {isAdmin ? "Open Dashboard" : "Organizer Login"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
