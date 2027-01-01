
"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Search, Tag } from "lucide-react";

import EventCard from "@/components/events/EventCard";
import LoadingState from "@/components/common/LoadingState";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";
import PageContainer from "@/components/common/PageContainer";

import { getEvents } from "@/lib/events";
import type { Event } from "@/lib/types";

function getDateKey(date: string): string {
  const parsedDate = new Date(date);

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// The category filter lives in the URL (?category=Concert) so a filtered list can be shared.
function readCategoryFromUrl(): string {
  return new URLSearchParams(window.location.search).get("category") ?? "";
}

function writeCategoryToUrl(category: string) {
  const url = new URL(window.location.href);
  if (category) url.searchParams.set("category", category);
  else url.searchParams.delete("category");
  window.history.replaceState(null, "", url);
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [category, setCategory] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getEvents();

      const publishedEvents = data.filter(
        (event) => event.status === "PUBLISHED"
      );

      setEvents(publishedEvents);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load events."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function run() {
      setCategory(readCategoryFromUrl());
      await loadEvents();
    }

    if (active) {
      run();
    }

    return () => {
      active = false;
    };
  }, [loadEvents]);

  // Categories that published events actually use, plus the one in the URL.
  const categories = Array.from(
    new Set(
      [...events.map((event) => event.category), category].filter(
        (value): value is string => Boolean(value)
      )
    )
  ).sort((a, b) => a.localeCompare(b));

  function handleCategoryChange(next: string) {
    setCategory(next);
    writeCategoryToUrl(next);
  }

  const filteredEvents = events.filter((event) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      event.title.toLowerCase().includes(searchText) ||
      event.venue.toLowerCase().includes(searchText);

    const matchesDate =
      !selectedDate ||
      getDateKey(event.startsAt) === selectedDate;

    const matchesCategory = !category || event.category === category;

    return matchesSearch && matchesDate && matchesCategory;
  });

  return (
    <PageContainer>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">
          Discover
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-foreground sm:text-4xl">
          Explore Events
        </h1>

        <p className="mt-2 text-muted">
          Discover upcoming events and find something interesting to attend.
        </p>
      </div>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          />
          <label htmlFor="event-search" className="sr-only">
            Search events
          </label>
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or venue..."
            className="w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="relative shrink-0">
          <Tag
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          />
          <label htmlFor="event-category" className="sr-only">
            Filter by category
          </label>
          <select
            id="event-category"
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-8 text-sm outline-none focus:border-primary sm:w-auto"
          >
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative shrink-0">
          <CalendarDays
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          />
          <label htmlFor="event-date" className="sr-only">
            Filter by date
          </label>
          <input
            id="event-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-border bg-surface py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading events..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={loadEvents}
        />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events available"
          message="There are currently no published events. Please check back later."
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="No matching events"
          message="Try changing your search, category or date."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
