"use client";

import Link from "next/link";
import { Eye, Heart, MousePointerClick, TrendingUp } from "lucide-react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
} from "@/components/dashboard/icons/AdminIcons";
import type {
  PostEngagement,
  SocialChannelAccount,
} from "@/types/content-promotion";
import type { SocialPublishingStats } from "@/types/dashboard-admin";

interface SocialMediaOverviewProps {
  accounts: SocialChannelAccount[];
  stats: SocialPublishingStats;
  socialMetricsAvailable: boolean;
  socialMetricsReason: string | null;
  socialTotals: PostEngagement | null;
}

export function SocialMediaOverview({
  accounts,
  stats,
  socialMetricsAvailable,
  socialMetricsReason,
  socialTotals,
}: SocialMediaOverviewProps) {
  const totalPosts =
    stats.published +
    stats.scheduled +
    stats.drafts +
    stats.pendingApproval +
    stats.failed;

  const connectedCount = accounts.filter((a) => a.status === "CONNECTED").length;
  const reach = socialTotals?.reach ?? 0;
  const interactions =
    (socialTotals?.likes ?? 0) +
    (socialTotals?.comments ?? 0) +
    (socialTotals?.shares ?? 0);
  const clicks = socialTotals?.clicks ?? 0;
  const engagementRate =
    reach > 0 ? ((interactions / reach) * 100).toFixed(1) : "0.0";

  return (
    <div className="flex flex-col rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-7 shadow-xs">
      {/* Header with Title & Manage Action */}
      <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#702832]">
            Social Media
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Content publishing pipeline and verified Meta Graph API metrics.
          </p>
        </div>

        <Link
          href="/admin/post-scheduling"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#702832] transition-colors hover:text-[#B69252]"
        >
          Manage &amp; Publish <ChevronRightIcon size={14} />
        </Link>
      </div>

      {/* Static Meta Platform Icons + Connection State */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            aria-label="Facebook"
            title="Facebook"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-xs"
          >
            <FacebookIcon size={22} />
          </div>
          <div
            aria-label="Instagram"
            title="Instagram"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FD1D1D] via-[#E1306C] to-[#C13584] text-white shadow-xs"
          >
            <InstagramIcon size={22} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {connectedCount === 0 ? (
            <Link
              href="/admin/post-scheduling"
              className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 font-semibold text-[#702832] hover:border-[#B69252]"
            >
              Connect your social media accounts to view performance →
            </Link>
          ) : (
            accounts
              .filter((a) => a.lastSyncedAt || a.syncError)
              .map((a) => (
                <span
                  key={a.platform}
                  className="rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-1 text-[11px] text-[#78716C]"
                >
                  {a.platform === "facebook" ? "Facebook" : "Instagram"}:{" "}
                  {a.syncError
                    ? a.syncError
                    : a.lastSyncedAt
                    ? `Last synced ${new Date(a.lastSyncedAt).toLocaleString()}`
                    : a.status}
                </span>
              ))
          )}
        </div>
      </div>

      {/* Verified Meta Engagement Metrics or Clear Unavailable State */}
      {socialMetricsAvailable && socialTotals ? (
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <span>Total Reach</span>
              <Eye className="h-4 w-4 text-[#B69252]" />
            </div>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#702832]">
              {reach.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[#78716C]">
              Verified Meta Graph Insights
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <span>Interactions</span>
              <Heart className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#292524]">
              {interactions.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[#78716C]">
              Likes, comments &amp; shares
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <span>Link Clicks</span>
              <MousePointerClick className="h-4 w-4 text-[#702832]" />
            </div>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#B69252]">
              {clicks.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[#78716C]">
              Tracked via Meta API
            </p>
          </div>

          <div className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <span>Engagement Rate</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 font-serif text-2xl font-bold text-emerald-700">
              {engagementRate}%
            </p>
            <p className="mt-0.5 text-[11px] text-[#78716C]">
              Interactions / reach
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/50 px-5 py-4 text-xs text-[#78716C]">
          {socialMetricsReason ||
            "Connect your social media accounts to view verified performance metrics."}
        </div>
      )}

      {/* Publishing Pipeline Breakdown (Database-backed) */}
      <div className="mt-5 rounded-xl border border-[#E8E1D7] bg-[#FFFFFF] p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Content Pipeline
          </span>
          <span className="text-[11px] text-[#78716C]">
            Total: {totalPosts} posts
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-5">
          <Link
            href="/admin/post-scheduling"
            className="rounded-lg bg-[#F8F5EE] p-4 transition-colors hover:bg-[#F5D7B9]/40"
          >
            <div className="mb-1 flex items-center justify-center gap-1 text-emerald-600">
              <CheckCircle2Icon size={14} />
              <span className="text-xs font-bold">Published</span>
            </div>
            <p className="font-serif text-xl font-bold text-[#292524]">
              {stats.published}
            </p>
          </Link>

          <Link
            href="/admin/post-scheduling"
            className="rounded-lg bg-[#F8F5EE] p-4 transition-colors hover:bg-[#F5D7B9]/40"
          >
            <div className="mb-1 flex items-center justify-center gap-1 text-blue-600">
              <ClockIcon size={14} />
              <span className="text-xs font-bold">Scheduled</span>
            </div>
            <p className="font-serif text-xl font-bold text-[#292524]">
              {stats.scheduled}
            </p>
          </Link>

          <Link
            href="/admin/content-organization"
            className="rounded-lg bg-[#F8F5EE] p-4 transition-colors hover:bg-[#F5D7B9]/40"
          >
            <div className="mb-1 flex items-center justify-center gap-1 text-[#78716C]">
              <span className="text-xs font-bold">Drafts</span>
            </div>
            <p className="font-serif text-xl font-bold text-[#292524]">
              {stats.drafts}
            </p>
          </Link>

          <Link
            href="/admin/content-approval"
            className="rounded-lg border border-amber-200/60 bg-amber-50/70 p-4 transition-colors hover:bg-amber-100/70"
          >
            <div className="mb-1 flex items-center justify-center gap-1 text-amber-700">
              <span className="text-xs font-bold">In Review</span>
            </div>
            <p className="font-serif text-xl font-bold text-amber-900">
              {stats.pendingApproval}
            </p>
          </Link>

          <Link
            href="/admin/post-scheduling"
            className="rounded-lg border border-rose-200/70 bg-rose-50/80 p-4 transition-colors hover:bg-rose-100/70"
          >
            <div className="mb-1 flex items-center justify-center gap-1 text-rose-700">
              <AlertTriangleIcon size={14} />
              <span className="text-xs font-bold">Failed</span>
            </div>
            <p className="font-serif text-xl font-bold text-rose-900">
              {stats.failed}
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
