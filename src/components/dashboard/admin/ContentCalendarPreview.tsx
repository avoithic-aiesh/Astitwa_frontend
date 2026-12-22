"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock } from "lucide-react";
import {
  ChevronRightIcon,
  FacebookIcon,
  InstagramIcon,
} from "@/components/dashboard/icons/AdminIcons";
import type {
  SocialPlatform,
  SocialPost,
  SocialPostStatus,
} from "@/types/content-promotion";

const STATUS_STYLE: Record<SocialPostStatus, string> = {
  SCHEDULED: "border-blue-200 bg-blue-50 text-blue-700",
  PENDING_APPROVAL: "border-amber-200 bg-amber-50 text-amber-800",
  DRAFT: "border-stone-200 bg-stone-100 text-stone-600",
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_LABEL: Record<SocialPostStatus, string> = {
  SCHEDULED: "Scheduled",
  PENDING_APPROVAL: "In Review",
  DRAFT: "Draft",
  PUBLISHED: "Published",
  FAILED: "Failed",
};

interface ContentCalendarPreviewProps {
  posts: SocialPost[];
}

export function ContentCalendarPreview({ posts }: ContentCalendarPreviewProps) {
  const [filterPlatform, setFilterPlatform] = useState<"all" | SocialPlatform>(
    "all"
  );

  const filteredPosts = useMemo(
    () =>
      [...posts]
        .filter((p) =>
          filterPlatform === "all" ? true : p.platforms.includes(filterPlatform)
        )
        .sort((a, b) =>
          `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
            `${b.scheduledDate} ${b.scheduledTime}`
          )
        )
        .slice(0, 6),
    [posts, filterPlatform]
  );

  return (
    <div className="flex flex-col rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-7 shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#E8E1D7] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#702832]">
            Content Calendar Preview
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Scheduled, drafted, and published posts across Instagram and Facebook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] p-0.5 text-xs font-semibold">
            {(["all", "instagram", "facebook"] as const).map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setFilterPlatform(plat)}
                className={`rounded-md px-2.5 py-1 capitalize transition ${
                  filterPlatform === plat
                    ? "bg-[#702832] text-white shadow-xs"
                    : "text-[#78716C] hover:text-[#292524]"
                }`}
              >
                {plat}
              </button>
            ))}
          </div>

          <Link
            href="/admin/content-calendar"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#702832] transition-colors hover:text-[#B69252]"
          >
            View Calendar <ChevronRightIcon size={14} />
          </Link>
        </div>
      </div>

      {/* Scheduled Content Cards or Empty State */}
      {filteredPosts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/50 p-8 text-center">
          <p className="font-serif text-base font-bold text-[#702832]">
            No content scheduled yet
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            Create a draft or schedule your first event announcement to populate your editorial calendar.
          </p>
          <Link
            href="/admin/post-scheduling"
            className="mt-4 inline-flex rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
          >
            Create Content Post
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between rounded-xl border border-[#E8E1D7] bg-[#FFFFFF] p-4 transition hover:border-[#B69252] hover:shadow-xs"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {post.platforms.includes("facebook") && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1877F2] text-white">
                        <FacebookIcon size={11} />
                      </span>
                    )}
                    {post.platforms.includes("instagram") && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#FD1D1D] to-[#C13584] text-white">
                        <InstagramIcon size={11} />
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-[#78716C]">
                      {post.format}
                    </span>
                  </div>

                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_STYLE[post.status]
                    }`}
                  >
                    {STATUS_LABEL[post.status]}
                  </span>
                </div>

                <Link
                  href="/admin/post-scheduling"
                  className="font-serif text-sm font-bold text-[#292524] line-clamp-2 hover:text-[#702832]"
                >
                  {post.title}
                </Link>
                {post.eventTitle && (
                  <p className="mt-1 truncate text-[11px] text-[#78716C]">
                    {post.eventTitle}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E8E1D7]/70 pt-2.5 text-xs text-[#78716C]">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5 text-[#B69252]" />
                  {post.scheduledDate}
                </span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Clock className="h-3.5 w-3.5" />
                  {post.scheduledTime}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
