"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "@/components/dashboard/icons/AdminIcons";
import type { EventAnalyticsRow, SocialPost } from "@/types/content-promotion";
import type { DateRange } from "@/types/dashboard-admin";

interface AnalyticsChartsProps {
  selectedRange?: DateRange;
  eventAnalytics: EventAnalyticsRow[];
  socialPosts: SocialPost[];
  socialMetricsAvailable: boolean;
  socialMetricsReason: string | null;
}

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function shortenTitle(title: string, maxLen = 14): string {
  if (title.length <= maxLen) return title;
  return `${title.slice(0, maxLen - 1)}…`;
}

export function AnalyticsCharts({
  selectedRange = "30d",
  eventAnalytics,
  socialPosts,
  socialMetricsAvailable,
  socialMetricsReason,
}: AnalyticsChartsProps) {
  const [activeSocialMetric, setActiveSocialMetric] = useState<
    "reach" | "engagement"
  >("reach");
  const [hoveredSocialIndex, setHoveredSocialIndex] = useState<number | null>(
    null
  );
  const [hoveredEventIndex, setHoveredEventIndex] = useState<number | null>(
    null
  );

  // Only plot verified social post metrics synced from Meta Graph API
  const socialSeries = useMemo(() => {
    if (!socialMetricsAvailable) return [];
    const synced = socialPosts.filter((p) => p.metricsSynced);

    const grouped = new Map<
      string,
      {
        isoDate: string;
        label: string;
        reach: number;
        engagement: number;
        clicks: number;
        postCount: number;
      }
    >();

    for (const post of synced) {
      const key = post.scheduledDate;
      const existing = grouped.get(key) ?? {
        isoDate: key,
        label: formatShortDate(key),
        reach: 0,
        engagement: 0,
        clicks: 0,
        postCount: 0,
      };
      existing.reach += post.engagement.reach;
      existing.engagement +=
        post.engagement.likes +
        post.engagement.comments +
        post.engagement.shares +
        post.engagement.clicks;
      existing.clicks += post.engagement.clicks;
      existing.postCount += 1;
      grouped.set(key, existing);
    }

    const sorted = Array.from(grouped.values()).sort((a, b) =>
      a.isoDate.localeCompare(b.isoDate)
    );
    return selectedRange === "7d" ? sorted.slice(-7) : sorted;
  }, [socialMetricsAvailable, socialPosts, selectedRange]);

  const eventSeries = useMemo(() => {
    return [...eventAnalytics]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 6)
      .map((ev) => ({
        id: ev.eventId,
        label: shortenTitle(ev.title, 15),
        fullTitle: ev.title,
        date: formatShortDate(ev.startsAt),
        capacity: ev.capacity,
        registrations: ev.registrationsCount,
        attendance: ev.checkedInCount,
      }));
  }, [eventAnalytics]);

  const totalRegistered = eventSeries.reduce(
    (sum, item) => sum + item.registrations,
    0
  );
  const totalCheckedIn = eventSeries.reduce(
    (sum, item) => sum + item.attendance,
    0
  );
  const totalCapacity = eventSeries.reduce(
    (sum, item) => sum + item.capacity,
    0
  );
  const capacityFillRate =
    totalCapacity > 0
      ? ((totalRegistered / totalCapacity) * 100).toFixed(1)
      : "0.0";
  const turnoutRate =
    totalRegistered > 0
      ? ((totalCheckedIn / totalRegistered) * 100).toFixed(1)
      : "0.0";

  const width = 600;
  const height = 240;
  const padding = { top: 20, right: 20, bottom: 35, left: 45 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const socialValues = socialSeries.map((d) => d[activeSocialMetric]);
  const maxSocial = Math.max(...socialValues, 10) * 1.15;

  const socialPoints = socialSeries.map((d, index) => {
    const x =
      socialSeries.length === 1
        ? padding.left + graphWidth / 2
        : padding.left +
          (index / Math.max(socialSeries.length - 1, 1)) * graphWidth;
    const y =
      padding.top +
      graphHeight -
      (d[activeSocialMetric] / maxSocial) * graphHeight;
    return { x, y, data: d };
  });

  const socialPathD = socialPoints.reduce((acc, point, i) => {
    if (i === 0) return `M ${point.x} ${point.y}`;
    const prev = socialPoints[i - 1];
    const cpX = (prev.x + point.x) / 2;
    return `${acc} C ${cpX} ${prev.y}, ${cpX} ${point.y}, ${point.x} ${point.y}`;
  }, "");

  const socialAreaD =
    socialPoints.length > 1
      ? `${socialPathD} L ${
          socialPoints[socialPoints.length - 1].x
        } ${height - padding.bottom} L ${socialPoints[0].x} ${
          height - padding.bottom
        } Z`
      : "";

  const maxRegistrations =
    Math.max(
      ...eventSeries.map((d) => Math.max(d.registrations, d.attendance)),
      5
    ) * 1.2;

  const peakSocial = socialValues.length > 0 ? Math.max(...socialValues) : 0;
  const totalClicks = socialSeries.reduce((sum, s) => sum + s.clicks, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Chart 1: Verified Social Content Performance */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-6 shadow-xs">
        <div>
          <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#702832]">
                Social Media Performance
              </h3>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Verified reach and engagement retrieved from Meta Graph API.
              </p>
            </div>

            {socialSeries.length > 0 && (
              <div className="flex rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveSocialMetric("reach")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    activeSocialMetric === "reach"
                      ? "bg-[#702832] text-white shadow-xs"
                      : "text-[#78716C] hover:text-[#292524]"
                  }`}
                >
                  Reach
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSocialMetric("engagement")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    activeSocialMetric === "engagement"
                      ? "bg-[#702832] text-white shadow-xs"
                      : "text-[#78716C] hover:text-[#292524]"
                  }`}
                >
                  Engagement
                </button>
              </div>
            )}
          </div>

          <div className="relative mt-4 w-full">
            {socialSeries.length === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/40 px-6 text-center">
                <p className="font-serif text-sm font-bold text-[#702832]">
                  Verified Social Metrics Unavailable
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#78716C]">
                  {socialMetricsReason ||
                    "Connect your social media accounts to view performance."}
                </p>
                <Link
                  href="/admin/post-scheduling"
                  className="mt-3 rounded-lg border border-[#702832]/30 px-3 py-1.5 text-xs font-semibold text-[#702832] hover:bg-[#702832] hover:text-white"
                >
                  Manage Social Accounts
                </Link>
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-60 w-full overflow-visible select-none"
              >
                <defs>
                  <linearGradient id="maroonGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#702832" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#702832" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padding.top + graphHeight * ratio;
                  const val = Math.round(maxSocial * (1 - ratio));
                  return (
                    <g key={ratio}>
                      <line
                        x1={padding.left}
                        y1={y}
                        x2={width - padding.right}
                        y2={y}
                        stroke="#E8E1D7"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padding.left - 8}
                        y={y + 3}
                        fill="#78716C"
                        fontSize="10"
                        textAnchor="end"
                      >
                        {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                      </text>
                    </g>
                  );
                })}

                {socialAreaD && (
                  <path d={socialAreaD} fill="url(#maroonGrad)" />
                )}
                {socialPoints.length > 1 && (
                  <path
                    d={socialPathD}
                    fill="none"
                    stroke="#702832"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {socialPoints.map((point, index) => {
                  const isHovered = hoveredSocialIndex === index;
                  const tipX = Math.max(
                    padding.left + 50,
                    Math.min(point.x, width - 55)
                  );
                  return (
                    <g key={point.data.isoDate}>
                      <text
                        x={point.x}
                        y={height - 10}
                        fill="#78716C"
                        fontSize="11"
                        textAnchor="middle"
                      >
                        {point.data.label}
                      </text>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="14"
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSocialIndex(index)}
                        onMouseLeave={() => setHoveredSocialIndex(null)}
                      />
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={isHovered ? "6" : "4"}
                        fill="#FFFFFF"
                        stroke="#702832"
                        strokeWidth="2.5"
                        className="pointer-events-none"
                      />
                      {isHovered && (
                        <g className="pointer-events-none">
                          <rect
                            x={tipX - 48}
                            y={Math.max(4, point.y - 44)}
                            width="96"
                            height="34"
                            rx="6"
                            fill="#702832"
                          />
                          <text
                            x={tipX}
                            y={Math.max(16, point.y - 30)}
                            fill="#FFFFFF"
                            fontSize="9.5"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {point.data.label} ({point.data.postCount} post)
                          </text>
                          <text
                            x={tipX}
                            y={Math.max(29, point.y - 17)}
                            fill="#F5D7B9"
                            fontSize="10"
                            fontWeight="600"
                            textAnchor="middle"
                          >
                            {point.data[activeSocialMetric].toLocaleString()}{" "}
                            {activeSocialMetric}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1D7] pt-3 text-xs text-[#78716C]">
          <span>
            {socialSeries.length > 0
              ? `Peak: ${peakSocial.toLocaleString()} ${activeSocialMetric} · ${totalClicks.toLocaleString()} link clicks`
              : "No synced social analytics yet"}
          </span>
          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-1 font-semibold text-[#702832] hover:text-[#B69252]"
          >
            Content Analytics <ChevronRightIcon size={14} />
          </Link>
        </div>
      </div>

      {/* Chart 2: Database Event Registrations & Check-Ins */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-6 shadow-xs">
        <div>
          <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-bold text-[#702832]">
                  Event Registrations &amp; Check-Ins
                </h3>
                {eventSeries.length > 0 && (
                  <span className="rounded-full border border-[#E8E1D7] bg-[#F8F5EE] px-2 py-0.5 text-[11px] font-bold text-[#702832]">
                    {capacityFillRate}% Capacity Fill
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Database registrations compared against verified gate check-ins.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#292524]">
                <span className="h-3 w-3 rounded-xs bg-[#702832]" />
                Registered
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#78716C]">
                <span className="h-3 w-3 rounded-xs bg-[#B69252]" />
                Checked In
              </span>
            </div>
          </div>

          <div className="relative mt-4 w-full">
            {eventSeries.length === 0 ? (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/40 px-6 text-center">
                <p className="font-serif text-sm font-bold text-[#702832]">
                  Analytics will be available once your organization has activity
                </p>
                <p className="mt-1 text-xs text-[#78716C]">
                  Create an event and collect registrations to visualize attendance metrics here.
                </p>
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-60 w-full overflow-visible select-none"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padding.top + graphHeight * ratio;
                  const val = Math.round(maxRegistrations * (1 - ratio));
                  return (
                    <g key={ratio}>
                      <line
                        x1={padding.left}
                        y1={y}
                        x2={width - padding.right}
                        y2={y}
                        stroke="#E8E1D7"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padding.left - 8}
                        y={y + 3}
                        fill="#78716C"
                        fontSize="10"
                        textAnchor="end"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {eventSeries.map((item, index) => {
                  const groupWidth = graphWidth / eventSeries.length;
                  const barWidth = Math.min(26, groupWidth * 0.26);
                  const centerX =
                    padding.left + index * groupWidth + groupWidth / 2;

                  const regHeight =
                    (item.registrations / maxRegistrations) * graphHeight;
                  const regY = padding.top + graphHeight - regHeight;

                  const attHeight =
                    (item.attendance / maxRegistrations) * graphHeight;
                  const attY = padding.top + graphHeight - attHeight;

                  const isHovered = hoveredEventIndex === index;
                  const tipX = Math.max(
                    padding.left + 65,
                    Math.min(centerX, width - 70)
                  );

                  return (
                    <g
                      key={item.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredEventIndex(index)}
                      onMouseLeave={() => setHoveredEventIndex(null)}
                    >
                      <rect
                        x={centerX - barWidth - 3}
                        y={regY}
                        width={barWidth}
                        height={Math.max(regHeight, 2)}
                        rx="3"
                        fill="#702832"
                        opacity={isHovered ? 1 : 0.9}
                      />
                      <rect
                        x={centerX + 3}
                        y={attY}
                        width={barWidth}
                        height={Math.max(attHeight, 2)}
                        rx="3"
                        fill="#B69252"
                        opacity={isHovered ? 1 : 0.88}
                      />
                      <text
                        x={centerX}
                        y={height - 10}
                        fill="#78716C"
                        fontSize="10.5"
                        textAnchor="middle"
                      >
                        {item.label}
                      </text>
                      {isHovered && (
                        <g className="pointer-events-none">
                          <rect
                            x={tipX - 64}
                            y={Math.max(4, Math.min(regY, attY) - 48)}
                            width="128"
                            height="40"
                            rx="6"
                            fill="#292524"
                          />
                          <text
                            x={tipX}
                            y={Math.max(16, Math.min(regY, attY) - 34)}
                            fill="#FFFFFF"
                            fontSize="9.5"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {item.date} · Cap {item.capacity}
                          </text>
                          <text
                            x={tipX}
                            y={Math.max(29, Math.min(regY, attY) - 20)}
                            fill="#F5D7B9"
                            fontSize="9"
                            textAnchor="middle"
                          >
                            Reg: {item.registrations} | In: {item.attendance}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1D7] pt-3 text-xs text-[#78716C]">
          <span>
            Check-In Turnout: {turnoutRate}% ({totalCheckedIn} /{" "}
            {totalRegistered})
          </span>
          <Link
            href="/admin/participants"
            className="inline-flex items-center gap-1 font-semibold text-[#702832] hover:text-[#B69252]"
          >
            Attendance Tracker <ChevronRightIcon size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
