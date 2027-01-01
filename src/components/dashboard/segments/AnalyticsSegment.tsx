"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Eye,
  Heart,
  MousePointerClick,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { AnalyticsCharts } from "@/components/dashboard/admin/AnalyticsCharts";
import {
  getOrganizationAnalytics,
  syncSocialMetrics,
} from "@/lib/contentStore";
import type { OrganizationAnalyticsResponse } from "@/types/content-promotion";
import type { DateRange } from "@/types/dashboard-admin";

export function AnalyticsSegment() {
  const [selectedRange, setSelectedRange] = useState<DateRange>("30d");
  const [analytics, setAnalytics] =
    useState<OrganizationAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getOrganizationAnalytics();
      setAnalytics(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load analytics."
      );
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  async function handleSync() {
    setSyncing(true);
    setError(null);
    try {
      await syncSocialMetrics();
      await loadAnalytics();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sync Meta metrics."
      );
    } finally {
      setSyncing(false);
    }
  }

  const syncedPosts = useMemo(
    () =>
      (analytics?.posts ?? [])
        .filter((p) => p.status === "PUBLISHED" && p.metricsSynced)
        .sort((a, b) => b.engagement.reach - a.engagement.reach),
    [analytics]
  );

  const socialTotals = analytics?.socialTotals ?? null;
  const reach = socialTotals?.reach ?? 0;
  const interactions =
    (socialTotals?.likes ?? 0) +
    (socialTotals?.comments ?? 0) +
    (socialTotals?.shares ?? 0);
  const clicks = socialTotals?.clicks ?? 0;
  const engagementRate =
    reach > 0 ? ((interactions / reach) * 100).toFixed(1) : "0.0";

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C] shadow-xs">
        Loading organization analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Event &amp; Content Analytics
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Database-driven event attendance and verified Meta Graph API social performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] p-1 text-xs font-semibold">
            {(
              [
                { id: "7d", label: "Last 7 Days" },
                { id: "30d", label: "Last 30 Days" },
                { id: "90d", label: "Last 3 Months" },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRange(r.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  selectedRange === r.id
                    ? "bg-[#702832] text-white shadow-xs"
                    : "text-[#78716C] hover:text-[#292524]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#702832] hover:border-[#B69252] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync Meta Insights"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      {/* KPI Cards: Only verified Meta metrics when available */}
      {analytics?.socialMetricsAvailable && socialTotals ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#78716C]">
              <span>Total Audience Reach</span>
              <Eye className="h-4 w-4 text-[#B69252]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#702832]">
              {reach.toLocaleString()}
            </p>
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              Across {syncedPosts.length} synced posts
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#78716C]">
              <span>Total Engagements</span>
              <Heart className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#292524]">
              {interactions.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#78716C]">
              Likes, comments &amp; shares
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#78716C]">
              <span>Avg Engagement Rate</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-emerald-700">
              {engagementRate}%
            </p>
            <p className="mt-1 text-xs text-[#78716C]">
              Interactions / reach
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#78716C]">
              <span>Event Link Clicks</span>
              <MousePointerClick className="h-4 w-4 text-[#702832]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#B69252]">
              {clicks.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#78716C]">
              Verified Meta clicks
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#E8E1D7] bg-white p-6 text-center shadow-xs">
          <p className="font-serif text-base font-bold text-[#702832]">
            Social Media Insights Unavailable
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            {analytics?.socialMetricsReason ||
              "Connect your Facebook Page or Instagram Professional account to view verified performance metrics."}
          </p>
          <Link
            href="/admin/post-scheduling"
            className="mt-3 inline-flex rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
          >
            Configure Meta Integration
          </Link>
        </div>
      )}

      {/* Interactive Charts */}
      <AnalyticsCharts
        selectedRange={selectedRange}
        eventAnalytics={analytics?.eventAnalytics ?? []}
        socialPosts={analytics?.posts ?? []}
        socialMetricsAvailable={analytics?.socialMetricsAvailable ?? false}
        socialMetricsReason={analytics?.socialMetricsReason ?? null}
      />

      {/* Published Content Performance Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E8E1D7] p-6">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#702832]">
              Verified Social Post Performance
            </h2>
            <p className="text-xs text-[#78716C]">
              Metrics retrieved from authorized Meta API responses only.
            </p>
          </div>
          <Link
            href="/admin/post-scheduling"
            className="text-xs font-semibold text-[#702832] hover:underline"
          >
            Open Social Publisher →
          </Link>
        </div>

        {syncedPosts.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78716C]">
            No synced post metrics recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E8E1D7] bg-[#F8F5EE] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                <tr>
                  <th className="px-5 py-3.5">Post Title &amp; Format</th>
                  <th className="px-5 py-3.5">Channels</th>
                  <th className="px-5 py-3.5">Reach</th>
                  <th className="px-5 py-3.5">Likes</th>
                  <th className="px-5 py-3.5">Comments</th>
                  <th className="px-5 py-3.5">Shares</th>
                  <th className="px-5 py-3.5">Clicks</th>
                  <th className="px-5 py-3.5">Eng. Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E1D7]/70">
                {syncedPosts.map((post) => {
                  const postInteractions =
                    post.engagement.likes +
                    post.engagement.comments +
                    post.engagement.shares;
                  const rate =
                    post.engagement.reach > 0
                      ? (
                          (postInteractions / post.engagement.reach) *
                          100
                        ).toFixed(1)
                      : "0.0";
                  return (
                    <tr key={post.id} className="hover:bg-[#F8F5EE]/40">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#292524]">
                          {post.title}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          {post.format} · {post.eventTitle || "General"}
                        </p>
                      </td>
                      <td className="px-5 py-4 capitalize text-xs font-medium text-[#702832]">
                        {post.platforms.join(", ")}
                      </td>
                      <td className="px-5 py-4 font-semibold">
                        {post.engagement.reach.toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        {post.engagement.likes.toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        {post.engagement.comments.toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        {post.engagement.shares.toLocaleString()}
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#702832]">
                        {post.engagement.clicks.toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
