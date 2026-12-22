"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Send,
} from "lucide-react";
import {
  getSocialPosts,
  publishSocialPostNow,
  rescheduleSocialPost,
} from "@/lib/contentStore";
import type {
  SocialPlatform,
  SocialPost,
  SocialPostStatus,
} from "@/types/content-promotion";

const STATUS_DOT: Record<SocialPostStatus, string> = {
  PUBLISHED: "bg-emerald-600",
  SCHEDULED: "bg-blue-600",
  PENDING_APPROVAL: "bg-amber-600",
  DRAFT: "bg-stone-500",
  FAILED: "bg-rose-600",
};

const STATUS_PILL: Record<SocialPostStatus, string> = {
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  SCHEDULED: "border-blue-200 bg-blue-50 text-blue-800",
  PENDING_APPROVAL: "border-amber-200 bg-amber-50 text-amber-800",
  DRAFT: "border-stone-200 bg-stone-100 text-stone-700",
  FAILED: "border-rose-200 bg-rose-50 text-rose-800",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ContentCalendarSegment() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(2026, 11, 1)
  );
  const [selectedDate, setSelectedDate] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"all" | SocialPlatform>(
    "all"
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  }

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await getSocialPosts());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load calendar.");
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now.toISOString().slice(0, 10));
    loadPosts();
  }, [loadPosts]);

  const filteredPosts = useMemo(
    () =>
      posts.filter((p) =>
        platformFilter === "all" ? true : p.platforms.includes(platformFilter)
      ),
    [posts, platformFilter]
  );

  const postsByDate = useMemo(() => {
    const map: Record<string, SocialPost[]> = {};
    for (const post of filteredPosts) {
      if (!map[post.scheduledDate]) map[post.scheduledDate] = [];
      map[post.scheduledDate].push(post);
    }
    return map;
  }, [filteredPosts]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        d
      ).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [currentMonth]);

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const selectedDayPosts = postsByDate[selectedDate] ?? [];

  function handlePrevMonth() {
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  }

  function handleNextMonth() {
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  }

  async function handlePublish(postId: string) {
    setError(null);
    try {
      const published = await publishSocialPostNow(postId);
      setPosts((prev) =>
        prev.map((p) => (p.id === published.id ? published : p))
      );
      showToast("Post published via Meta Graph API!");
    } catch (err) {
      await loadPosts();
      setError(
        err instanceof Error ? err.message : "Could not publish via Meta API."
      );
    }
  }

  async function handleRescheduleNextDay(post: SocialPost) {
    const d = new Date(post.scheduledDate);
    d.setDate(d.getDate() + 1);
    const nextIso = d.toISOString().slice(0, 10);
    setError(null);
    try {
      const updated = await rescheduleSocialPost(
        post.id,
        nextIso,
        post.scheduledTime
      );
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setSelectedDate(nextIso);
      showToast(`Rescheduled "${post.title}" to ${nextIso}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reschedule post.");
    }
  }

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#F5D7B9]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Content Calendar
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            View scheduled, drafted, pending approval, and published social media content by date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] p-1 text-xs font-semibold">
            {(["all", "instagram", "facebook"] as const).map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setPlatformFilter(plat)}
                className={`rounded-lg px-3 py-1.5 capitalize transition ${
                  platformFilter === plat
                    ? "bg-[#702832] text-white"
                    : "text-[#78716C] hover:text-[#292524]"
                }`}
              >
                {plat}
              </button>
            ))}
          </div>

          <Link
            href="/admin/post-scheduling"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#5C1E26]"
          >
            <Plus className="h-4 w-4" />
            Schedule Post
          </Link>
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

      {/* Calendar Grid + Day Detail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs xl:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#702832]">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="rounded-lg border border-[#E8E1D7] p-2 text-[#702832] hover:bg-[#F8F5EE]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="rounded-lg border border-[#E8E1D7] p-2 text-[#702832] hover:bg-[#F8F5EE]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider text-[#78716C] mb-2">
            {WEEKDAYS.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-[#78716C]">
              Loading editorial calendar...
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((cell, idx) => {
                if (!cell.iso || !cell.day) {
                  return <div key={`empty-${idx}`} className="min-h-20" />;
                }
                const dayPosts = postsByDate[cell.iso] ?? [];
                const isSelected = selectedDate === cell.iso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`flex min-h-20 flex-col items-start justify-between rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? "border-[#702832] bg-[#FDF4F5] ring-2 ring-[#702832]/15"
                        : "border-[#E8E1D7] bg-white hover:border-[#B69252]"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#292524]">
                      {cell.day}
                    </span>

                    {dayPosts.length > 0 && (
                      <div className="mt-1 flex w-full flex-col gap-1">
                        {dayPosts.slice(0, 2).map((p) => (
                          <span
                            key={p.id}
                            className="flex items-center gap-1 truncate rounded bg-[#F8F5EE] px-1 py-0.5 text-[10px] font-medium text-[#292524]"
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                STATUS_DOT[p.status]
                              }`}
                            />
                            <span className="truncate">{p.title}</span>
                          </span>
                        ))}
                        {dayPosts.length > 2 && (
                          <span className="text-[10px] font-semibold text-[#702832]">
                            +{dayPosts.length - 2} more
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Date Detail */}
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs xl:col-span-4">
          <div className="border-b border-[#E8E1D7] pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B69252]">
              Scheduled Queue
            </p>
            <h3 className="mt-1 font-serif text-lg font-bold text-[#702832]">
              {selectedDate || "Select a Date"}
            </h3>
          </div>

          {selectedDayPosts.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#E8E1D7] bg-[#F8F5EE]/50 p-6 text-center">
              <CalendarDays className="mx-auto h-7 w-7 text-[#B69252]" />
              <p className="mt-2 text-xs font-semibold text-[#702832]">
                No posts scheduled for this date
              </p>
              <Link
                href="/admin/post-scheduling"
                className="mt-3 inline-flex rounded-lg bg-[#702832] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Create Post
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {selectedDayPosts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/40 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        STATUS_PILL[post.status]
                      }`}
                    >
                      {post.status.replace(/_/g, " ")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#78716C]">
                      <Clock className="h-3 w-3" />
                      {post.scheduledTime}
                    </span>
                  </div>

                  <p className="font-serif text-sm font-bold text-[#292524]">
                    {post.title}
                  </p>
                  <p className="text-[11px] capitalize text-[#78716C]">
                    {post.platforms.join(" · ")} · {post.format}
                  </p>

                  {post.status !== "PUBLISHED" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePublish(post.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#702832] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#5C1E26]"
                      >
                        <Send className="h-3 w-3" />
                        Publish via Meta
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRescheduleNextDay(post)}
                        className="rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#292524] hover:border-[#B69252]"
                      >
                        Move +1 Day
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
