"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import { AdminTaskTrackingSection } from "@/components/dashboard/admin/AdminTaskTrackingSection";
import { AnalyticsCharts } from "@/components/dashboard/admin/AnalyticsCharts";
import { ContentCalendarPreview } from "@/components/dashboard/admin/ContentCalendarPreview";
import { DashboardHeader } from "@/components/dashboard/admin/DashboardHeader";
import { OverviewMetrics } from "@/components/dashboard/admin/OverviewMetrics";
import { SocialMediaOverview } from "@/components/dashboard/admin/SocialMediaOverview";
import {
  UpcomingEventsSection,
  type EventParticipantSummary,
} from "@/components/dashboard/admin/UpcomingEventsSection";
import { getAdminEvents } from "@/lib/admin";
import {
  computeContentStats,
  getOrganizationAnalytics,
} from "@/lib/contentStore";
import type { OrganizationAnalyticsResponse } from "@/types/content-promotion";
import type { Event } from "@/lib/types";
import type { MetricCardData } from "@/types/dashboard-admin";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [analytics, setAnalytics] =
    useState<OrganizationAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [eventList, analyticsRes] = await Promise.all([
        getAdminEvents(),
        getOrganizationAnalytics(),
      ]);
      setEvents(eventList);
      setAnalytics(analyticsRes);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Could not load organization dashboard data."
      );
      setEvents([]);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      setLoadError("Please sign in with an organization admin account.");
      return;
    }
    loadDashboard();
  }, [authLoading, user, loadDashboard]);

  const socialPosts = useMemo(
    () => analytics?.posts ?? [],
    [analytics]
  );
  const socialStats = useMemo(
    () => computeContentStats(socialPosts),
    [socialPosts]
  );

  const participantStats = useMemo(() => {
    const map: Record<string, EventParticipantSummary> = {};
    for (const row of analytics?.eventAnalytics ?? []) {
      map[row.eventId] = {
        totalGuests: row.registrationsCount,
        confirmed: row.registrationsCount,
        checkedIn: row.checkedInCount,
        vipCount: row.vipCount,
      };
    }
    return map;
  }, [analytics]);

  const metrics: MetricCardData[] = useMemo(() => {
    const publishedEvents = events.filter(
      (e) => e.status === "PUBLISHED"
    ).length;
    const draftEvents = events.filter((e) => e.status === "DRAFT").length;

    const totalRegistered = (analytics?.eventAnalytics ?? []).reduce(
      (sum, row) => sum + row.registrationsCount,
      0
    );
    const totalCheckedIn = (analytics?.eventAnalytics ?? []).reduce(
      (sum, row) => sum + row.checkedInCount,
      0
    );
    const totalVip = (analytics?.eventAnalytics ?? []).reduce(
      (sum, row) => sum + row.vipCount,
      0
    );

    return [
      {
        id: "events",
        title: "Total Events",
        value: loading ? "—" : events.length,
        change: `${publishedEvents} published`,
        isPositive: publishedEvents > 0,
        subInfo: `${publishedEvents} Published · ${draftEvents} Drafts`,
        href: "/admin/events",
        iconName: "events",
      },
      {
        id: "registrations",
        title: "Total Registrations",
        value: loading ? "—" : totalRegistered.toLocaleString("en-US"),
        change: `${totalCheckedIn} checked in`,
        isPositive: totalRegistered > 0,
        subInfo: `${totalCheckedIn} Checked In · ${totalVip} VIP Guests`,
        href: "/admin/participants",
        iconName: "registrations",
      },
      {
        id: "posts",
        title: "Published Posts",
        value: loading ? "—" : socialStats.published,
        change: `${socialStats.scheduled} scheduled`,
        isPositive: socialStats.published > 0,
        subInfo: `${socialStats.scheduled} Scheduled · ${socialStats.pendingApproval} In Review`,
        href: "/admin/post-scheduling",
        iconName: "posts",
      },
    ];
  }, [events, analytics, socialStats, loading]);

  return (
    <div className="min-h-full pb-16">
      {/* 1. Welcome Header, Notifications Shortcut, Primary Action, and Profile */}
      <DashboardHeader />

      {/* Main Workspace Body */}
      <div className="mx-auto max-w-[1600px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm text-rose-700"
          >
            <span>Unable to load database records: {loadError}</span>
            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
          </div>
        )}

        {/* 2. Summary KPI Cards */}
        <section aria-label="Key Performance Indicators">
          <OverviewMetrics metrics={metrics} />
        </section>

        {/* 3. Upcoming & Active Events */}
        <section aria-label="Upcoming Events">
          <UpcomingEventsSection
            events={events}
            participantStats={participantStats}
          />
        </section>

        {/* 4. Social Media Overview */}
        <section aria-label="Social Media Overview">
          <SocialMediaOverview
            accounts={analytics?.accounts ?? []}
            stats={socialStats}
            socialMetricsAvailable={analytics?.socialMetricsAvailable ?? false}
            socialMetricsReason={analytics?.socialMetricsReason ?? null}
            socialTotals={analytics?.socialTotals ?? null}
          />
        </section>

        {/* 5. Content Calendar Preview */}
        <section aria-label="Content Calendar Preview">
          <ContentCalendarPreview posts={socialPosts} />
        </section>

        {/* 6. Analytics & Performance Charts */}
        <section aria-label="Performance Analytics">
          <AnalyticsCharts
            eventAnalytics={analytics?.eventAnalytics ?? []}
            socialPosts={socialPosts}
            socialMetricsAvailable={analytics?.socialMetricsAvailable ?? false}
            socialMetricsReason={analytics?.socialMetricsReason ?? null}
          />
        </section>

        {/* 7. Task & Milestone Tracking */}
        <section aria-label="Task and Milestone Tracking">
          <AdminTaskTrackingSection />
        </section>
      </div>
    </div>
  );
}
