"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Send,
} from "lucide-react";
import {
  getSocialPosts,
  publishSocialPostNow,
  updateSocialPostStatus,
} from "@/lib/contentStore";
import type { SocialPost, SocialPostStatus } from "@/types/content-promotion";
import { useAuth } from "@/components/auth/AuthContext";
import { isOrganizationOwner } from "@/lib/roles";

export function ContentApprovalSegment() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [activeTab, setActiveTab] =
    useState<SocialPostStatus>("PENDING_APPROVAL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const { user } = useAuth();
  // The organization owner approves content; other admins submit it.
  const isOwner = isOrganizationOwner(user);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await getSocialPosts());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load approval queue."
      );
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handleStatusDecision(
    id: string,
    nextStatus: "DRAFT" | "SCHEDULED",
    msg: string
  ) {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateSocialPostStatus(id, nextStatus);
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update post.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePublishNow(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const published = await publishSocialPostNow(id);
      setPosts((prev) =>
        prev.map((p) => (p.id === published.id ? published : p))
      );
      showToast("Published via Meta Graph API!");
    } catch (err) {
      await loadPosts();
      setError(
        err instanceof Error
          ? err.message
          : "Meta Graph API publishing failed."
      );
    } finally {
      setBusyId(null);
    }
  }

  const filteredPosts = useMemo(
    () => posts.filter((p) => p.status === activeTab),
    [posts, activeTab]
  );

  const pendingCount = posts.filter(
    (p) => p.status === "PENDING_APPROVAL"
  ).length;

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#F5D7B9]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-2xl font-bold text-[#702832]">
              Content Approval Queue
            </h1>
            {pendingCount > 0 && (
              <span className="rounded-full bg-[#D3544D] px-2.5 py-0.5 text-xs font-bold text-white">
                {pendingCount} Pending
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            {isOwner
              ? "Review promotional copy, attached media, and schedules before posts are queued or published."
              : "Posts submitted here are reviewed by your organization owner before they are scheduled or published."}
          </p>
        </div>

        <div className="flex flex-wrap rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] p-1 text-xs font-semibold self-start sm:self-auto">
          {(
            [
              { id: "PENDING_APPROVAL", label: "Pending" },
              { id: "SCHEDULED", label: "Approved / Scheduled" },
              { id: "PUBLISHED", label: "Published" },
              { id: "DRAFT", label: "Changes Requested" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeTab === tab.id
                  ? "bg-[#702832] text-white shadow-xs"
                  : "text-[#78716C] hover:text-[#292524]"
              }`}
            >
              {tab.label} ({posts.filter((p) => p.status === tab.id).length})
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadPosts}
            className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
          >
            Refresh
          </button>
        </div>
      )}

      {/* Posts List */}
      {loading ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C] shadow-xs">
          Loading content approval queue...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-12 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
            No posts in this queue
          </h3>
          <p className="mt-1 text-xs text-[#78716C]">
            Submit posts for approval from the Social Publisher or switch tabs above.
          </p>
          <Link
            href="/admin/post-scheduling"
            className="mt-4 inline-flex rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white"
          >
            Open Social Publisher
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs transition hover:border-[#B69252]"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start flex-1">
                  {post.mediaUrl && (
                    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl border border-[#E8E1D7] bg-[#2a0a13] sm:w-44">
                      <Image
                        src={post.mediaUrl}
                        alt={post.title}
                        fill
                        unoptimized={!post.mediaUrl.startsWith("/")}
                        sizes="176px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {post.eventTitle && (
                        <span className="rounded-md border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-0.5 font-bold text-[#702832]">
                          {post.eventTitle}
                        </span>
                      )}
                      <span className="rounded-md bg-[#B69252]/15 px-2 py-0.5 font-semibold capitalize text-[#8c6a22]">
                        {post.platforms.join(" · ")} · {post.format}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#78716C]">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {post.scheduledDate} <Clock className="ml-1 h-3.5 w-3.5" />{" "}
                        {post.scheduledTime}
                      </span>
                    </div>

                    <h2 className="font-serif text-xl font-bold text-[#292524]">
                      {post.title}
                    </h2>

                    <div className="rounded-xl border border-[#E8E1D7]/80 bg-[#F8F5EE]/60 p-4 text-xs sm:text-sm text-[#292524]">
                      <p className="whitespace-pre-line leading-relaxed">
                        {post.caption}
                      </p>
                      {post.hashtags.length > 0 && (
                        <p className="mt-2 text-xs font-semibold text-[#8c6a22]">
                          {post.hashtags.join(" ")}
                        </p>
                      )}
                      <p className="mt-2 border-t border-[#E8E1D7]/60 pt-2 text-[11px] text-[#78716C]">
                        Submitted by{" "}
                        <strong className="text-[#702832]">{post.author}</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {post.status === "PENDING_APPROVAL" && !isOwner && (
                  <p className="shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 lg:max-w-48">
                    Waiting for the organization owner&apos;s review.
                  </p>
                )}

                {post.status === "PENDING_APPROVAL" && isOwner && (
                  <div className="flex flex-wrap gap-2 lg:flex-col shrink-0">
                    <button
                      type="button"
                      disabled={busyId === post.id}
                      onClick={() =>
                        handleStatusDecision(
                          post.id,
                          "SCHEDULED",
                          "Approved and added to publishing schedule!"
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve &amp; Schedule
                    </button>

                    <button
                      type="button"
                      disabled={busyId === post.id}
                      onClick={() => handlePublishNow(post.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Publish via Meta
                    </button>

                    <button
                      type="button"
                      disabled={busyId === post.id}
                      onClick={() =>
                        handleStatusDecision(
                          post.id,
                          "DRAFT",
                          "Returned to Drafts for copy revisions."
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <AlertCircle className="h-4 w-4" />
                      Request Changes
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
