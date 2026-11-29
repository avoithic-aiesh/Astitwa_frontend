"use client";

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

  const metrics = getMetricsByDateRange(selectedRange);

  return (
    <div className="min-h-full pb-16">
      {/* 1. Welcome Header, Org Identity, Date Filter, and Quick Actions */}
      <DashboardHeader />

      {/* Main Workspace Body */}
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* 2. Four Summary Cards */}
        <section aria-label="Key Performance Indicators">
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
