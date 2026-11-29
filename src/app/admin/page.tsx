"use client";

import { useEffect, useState } from "react";
import { getAdminEvents } from "@/lib/admin";
import { useAuth } from "@/components/auth/AuthContext";
import type { Event } from "@/lib/types";
import { DashboardHeader } from "@/components/dashboard/admin/DashboardHeader";
import { OverviewMetrics } from "@/components/dashboard/admin/OverviewMetrics";
import { SocialMediaOverview } from "@/components/dashboard/admin/SocialMediaOverview";
import { ContentCalendarPreview } from "@/components/dashboard/admin/ContentCalendarPreview";
import { AnalyticsCharts } from "@/components/dashboard/admin/AnalyticsCharts";
import {
  getMetricsByDateRange,
  mockSocialAccounts,
  mockSocialStats,
} from "@/data/mockDashboardData";
import type { DateRange } from "@/types/dashboard-admin";

export default function DashboardPage() {
  const selectedRange: DateRange = "30d";

  const [events, setEvents] = useState<Event[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    // Wait until the session has been validated; the token lives in
    // sessionStorage, so a request without a confirmed user goes out
    // unauthenticated and the backend answers "Login required".
    if (authLoading) return;
    if (!user) {
      setLoadError("You're not signed in on this tab. Please log in again.");
      return;
    }

    let cancelled = false;
    setLoadError(null);
    getAdminEvents()
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Could not load events.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  // Events and registrations are live; Published Posts is still mock data
  // because the backend has no social-posts endpoint yet.
  const metrics = getMetricsByDateRange(selectedRange).map((m) => {
    if (m.id === "events") {
      return { ...m, value: events ? events.length : "—" };
    }
    if (m.id === "registrations") {
      const hasCounts = events?.some((e) => typeof e.registeredCount === "number");
      const total = events?.reduce((sum, e) => sum + (e.registeredCount ?? 0), 0) ?? 0;
      return {
        ...m,
        value: events && hasCounts ? total.toLocaleString("en-US") : "—",
      };
    }
    return m;
  });

  return (
    <div className="min-h-full pb-16">
      {/* 1. Welcome Header, Org Identity, Date Filter, and Quick Actions */}
      <DashboardHeader />

      {/* Main Workspace Body */}
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* 2. Four Summary Cards */}
        <section aria-label="Key Performance Indicators">
          {loadError && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
            >
              Couldn&apos;t load live event data: {loadError}
            </p>
          )}
          <OverviewMetrics metrics={metrics} />
        </section>

        {/* 3. Social Media Overview */}
        <section aria-label="Social Media Overview">
          <SocialMediaOverview
            accounts={mockSocialAccounts}
            stats={mockSocialStats}
          />
        </section>

        {/* 4. Content Calendar Preview */}
        <section aria-label="Content Calendar Preview">
          <ContentCalendarPreview />
        </section>

        {/* 5. Analytics & Performance Charts */}
        <section aria-label="Performance Analytics">
          <AnalyticsCharts />
        </section>
      </div>
    </div>
  );
}
