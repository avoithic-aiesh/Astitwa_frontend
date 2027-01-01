"use client";

import Link from "next/link";
import {
  CalendarDaysIcon,
  SendIcon,
  TrendingUpIcon,
} from "@/components/dashboard/icons/AdminIcons";
import type { MetricCardData } from "@/types/dashboard-admin";

interface OverviewMetricsProps {
  metrics: MetricCardData[];
}

export function OverviewMetrics({ metrics }: OverviewMetricsProps) {
  const getIcon = (iconName: MetricCardData["iconName"]) => {
    switch (iconName) {
      case "events":
        return <CalendarDaysIcon size={22} className="text-[#702832]" />;
      case "registrations":
        return <TrendingUpIcon size={22} className="text-[#B69252]" />;
      case "posts":
        return <SendIcon size={20} className="text-[#702832]" />;
    }
  };

  const getContainerBg = (iconName: MetricCardData["iconName"]) => {
    switch (iconName) {
      case "events":
        return "bg-[#702832]/10 border-[#702832]/20";
      case "registrations":
        return "bg-[#B69252]/15 border-[#B69252]/30";
      case "posts":
        return "bg-[#F5D7B9] border-[#B69252]/30";
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {metrics.filter((item) => item.id !== "team").map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="group relative flex min-h-[136px] flex-col overflow-hidden rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B69252] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B69252]"
        >
          {/* Subtle decorative background watermarks */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full bg-[#B69252]/5 blur-xl transition-all group-hover:scale-125"
          />

          {/* Top row: Label & Icon */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base font-semibold uppercase tracking-wider text-[#78716C]">
                {item.title}
              </p>
            </div>

            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${getContainerBg(
                item.iconName
              )}`}
            >
              {getIcon(item.iconName)}
            </div>
          </div>

          {/* Big Stat + Relevant Sub-info */}
          <div className="mt-3 flex flex-1 flex-col items-center justify-center text-center">
            <span className="font-serif text-[36px] font-extrabold leading-none tracking-tight tabular-nums text-[#292524] md:text-[42px]">
              {item.value}
            </span>
            {item.subInfo && (
              <span className="mt-2 text-xs font-medium text-[#78716C]">
                {item.subInfo}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
