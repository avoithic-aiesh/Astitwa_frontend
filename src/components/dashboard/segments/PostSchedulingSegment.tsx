"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Unlink,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { getAdminEvents } from "@/lib/admin";
import { isOrganizationOwner } from "@/lib/roles";
import {
  connectSocialAccount,
  createSocialPost,
  deleteSocialPost,
  disconnectSocialAccount,
  getMediaAssets,
  getPromoCopyForEvent,
  getSocialAccounts,
  getSocialPosts,
  publishSocialPostNow,
  syncSocialMetrics,
} from "@/lib/contentStore";
import {
  FacebookIcon,
  InstagramIcon,
} from "@/components/dashboard/icons/AdminIcons";
import type { Event } from "@/lib/types";
import type {
  MediaAsset,
  PostFormat,
  SocialChannelAccount,
  SocialPlatform,
  SocialPost,
  SocialPostStatus,
} from "@/types/content-promotion";

const STATUS_BADGE: Record<SocialPostStatus, string> = {
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SCHEDULED: "border-blue-200 bg-blue-50 text-blue-700",
  PENDING_APPROVAL: "border-amber-200 bg-amber-50 text-amber-800",
  DRAFT: "border-stone-200 bg-stone-100 text-stone-700",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_LABEL: Record<SocialPostStatus, string> = {
  PUBLISHED: "Published",
  SCHEDULED: "Scheduled",
  PENDING_APPROVAL: "In Review",
  DRAFT: "Draft",
  FAILED: "Failed",
};

export function PostSchedulingSegment() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("eventId") ?? "";
  const initialMediaId = searchParams.get("mediaId") ?? "";

  const { user, loading: authLoading } = useAuth();
  // The organization owner approves content; other admins submit it for review.
  const isOwner = isOrganizationOwner(user);

  const [events, setEvents] = useState<Event[]>([]);
  const [accounts, setAccounts] = useState<SocialChannelAccount[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"ALL" | SocialPostStatus>(
    "ALL"
  );
  const [showComposer, setShowComposer] = useState(
    Boolean(initialEventId || initialMediaId)
  );
  const [connectingPlatform, setConnectingPlatform] =
    useState<SocialPlatform | null>(null);
  const [metaAccountIdInput, setMetaAccountIdInput] = useState("");
  const [metaTokenInput, setMetaTokenInput] = useState("");
  const [metaBusy, setMetaBusy] = useState(false);

  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Composer state
  const [eventId, setEventId] = useState(initialEventId);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtagsText, setHashtagsText] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([
    "instagram",
    "facebook",
  ]);
  const [format, setFormat] = useState<PostFormat>("Post");
  const [mediaAssetId, setMediaAssetId] = useState(initialMediaId);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("18:30");

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [evtList, accList, mediaList, postList] = await Promise.all([
        getAdminEvents(),
        getSocialAccounts(),
        getMediaAssets(),
        getSocialPosts(),
      ]);
      setEvents(evtList);
      setAccounts(accList);
      setMediaAssets(mediaList);
      setPosts(postList);
      if (evtList.length > 0) {
        setEventId((prev) => prev || evtList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load social publishing workspace."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setScheduledDate((prev) => prev || new Date().toISOString().slice(0, 10));
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    loadAll();
  }, [authLoading, user, loadAll]);

  const selectedMedia = useMemo(
    () => mediaAssets.find((m) => m.id === mediaAssetId) ?? null,
    [mediaAssets, mediaAssetId]
  );

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === eventId) ?? null,
    [events, eventId]
  );

  async function handleFillFromPromoCopy() {
    if (!selectedEvent) return;
    try {
      const copy = await getPromoCopyForEvent(selectedEvent.id);
      if (!copy) {
        showToast("No saved promo copy found for this event yet.");
        return;
      }
      setTitle(copy.headline || selectedEvent.title);
      setCaption(copy.instagramCaption || copy.facebookPost || "");
      setHashtagsText(copy.hashtags.join(" "));
      showToast("Loaded saved promotional copy for selected event!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load promo copy.");
    }
  }

  function togglePlatform(platform: SocialPlatform) {
    setPlatforms((prev) =>
      prev.includes(platform)
        ? prev.length > 1
          ? prev.filter((p) => p !== platform)
          : prev
        : [...prev, platform]
    );
  }

  async function handleCreatePost(
    targetStatus: "DRAFT" | "PENDING_APPROVAL" | "SCHEDULED",
    publishImmediately = false,
    e?: FormEvent
  ) {
    if (e) e.preventDefault();
    if (!title.trim() || !caption.trim()) {
      showToast("Please enter both a post title and caption.");
      return;
    }
    setError(null);

    const parsedTags = hashtagsText
      .split(/\s+/)
      .map((t) => (t.startsWith("#") || !t ? t : `#${t}`))
      .filter(Boolean);

    try {
      const created = await createSocialPost({
        eventId: selectedEvent?.id,
        title: title.trim(),
        caption: caption.trim(),
        hashtags: parsedTags,
        platforms,
        format,
        mediaAssetId: selectedMedia?.id,
        mediaUrl: selectedMedia?.url,
        mediaType: selectedMedia?.type,
        scheduledDate,
        scheduledTime,
        status: targetStatus,
      });

      let finalPost = created;
      if (publishImmediately) {
        finalPost = await publishSocialPostNow(created.id);
      }

      setPosts((prev) => [finalPost, ...prev]);
      setTitle("");
      setCaption("");
      setShowComposer(false);

      showToast(
        publishImmediately
          ? "Published post via Meta Graph API!"
          : targetStatus === "SCHEDULED"
          ? `Scheduled post for ${scheduledDate} at ${scheduledTime}!`
          : targetStatus === "PENDING_APPROVAL"
          ? "Submitted post to Content Approval queue!"
          : "Saved post as draft."
      );
    } catch (err) {
      await loadAll();
      setError(
        err instanceof Error ? err.message : "Could not save or publish post."
      );
    }
  }

  async function handlePublishNow(postId: string) {
    setPublishingId(postId);
    setError(null);
    try {
      const published = await publishSocialPostNow(postId);
      setPosts((prev) =>
        prev.map((p) => (p.id === published.id ? published : p))
      );
      showToast("Published via Meta Graph API!");
    } catch (err) {
      await loadAll();
      setError(
        err instanceof Error
          ? err.message
          : "Publishing failed — verify Meta connection and permissions."
      );
    } finally {
      setPublishingId(null);
    }
  }

  async function handleDeletePost(postId: string) {
    setError(null);
    try {
      await deleteSocialPost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showToast("Post removed from queue.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete post.");
    }
  }

  async function handleConnectMeta(e: FormEvent) {
    e.preventDefault();
    if (!connectingPlatform) return;
    setMetaBusy(true);
    setError(null);
    try {
      await connectSocialAccount({
        platform: connectingPlatform,
        externalAccountId: metaAccountIdInput.trim(),
        accessToken: metaTokenInput.trim(),
      });
      setConnectingPlatform(null);
      setMetaAccountIdInput("");
      setMetaTokenInput("");
      await loadAll();
      showToast(`Verified and connected ${connectingPlatform} Meta account!`);
    } catch (err) {
      await loadAll();
      setError(
        err instanceof Error
          ? err.message
          : "Meta Graph API verification failed."
      );
    } finally {
      setMetaBusy(false);
    }
  }

  async function handleDisconnectMeta(platform: SocialPlatform) {
    setMetaBusy(true);
    setError(null);
    try {
      const updated = await disconnectSocialAccount(platform);
      setAccounts(updated);
      showToast(`Disconnected ${platform} account.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not disconnect account."
      );
    } finally {
      setMetaBusy(false);
    }
  }

  async function handleSyncInsights() {
    setMetaBusy(true);
    setError(null);
    try {
      const res = await syncSocialMetrics();
      setAccounts(res.accounts);
      setPosts(res.posts);
      if (res.errors.length > 0) {
        setError(res.errors.join(" | "));
      } else {
        showToast(`Synced Meta Insights for ${res.syncedPosts} post(s).`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sync Meta Insights."
      );
    } finally {
      setMetaBusy(false);
    }
  }

  const filteredPosts = useMemo(
    () =>
      posts.filter((p) =>
        statusFilter === "ALL" ? true : p.status === statusFilter
      ),
    [posts, statusFilter]
  );

  const failedPosts = posts.filter((p) => p.status === "FAILED");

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
            Social Media Publishing &amp; Scheduling
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Connect official Meta Facebook &amp; Instagram accounts, schedule posts, and publish with verified API responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={metaBusy}
            onClick={handleSyncInsights}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-white px-3.5 py-2 text-xs font-semibold text-[#702832] hover:border-[#B69252] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${metaBusy ? "animate-spin" : ""}`} />
            Sync Meta Insights
          </button>
          <Link
            href="/admin/content-calendar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832] hover:border-[#B69252]"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Calendar View
          </Link>
          <button
            type="button"
            onClick={() => setShowComposer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#5C1E26]"
          >
            <Plus className="h-4 w-4" />
            {showComposer ? "Close Composer" : "Create & Schedule Post"}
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

      {/* Official Meta Accounts Integration Status */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {accounts.map((acc) => {
          const isFb = acc.platform === "facebook";
          return (
            <div
              key={acc.platform}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${
                    isFb
                      ? "bg-[#1877F2]"
                      : "bg-gradient-to-tr from-[#FD1D1D] via-[#E1306C] to-[#C13584]"
                  }`}
                >
                  {isFb ? <FacebookIcon size={20} /> : <InstagramIcon size={20} />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#292524] capitalize">
                      {acc.platform}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        acc.connected
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-stone-100 text-stone-600 border border-stone-200"
                      }`}
                    >
                      {acc.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#78716C]">
                    {acc.connected
                      ? `${acc.accountName || acc.externalAccountId}${
                          acc.lastSyncedAt
                            ? ` · Synced ${new Date(
                                acc.lastSyncedAt
                              ).toLocaleString()}`
                            : ""
                        }`
                      : acc.syncError ||
                        "Disconnected — connect via Meta Graph API token"}
                  </p>
                </div>
              </div>

              {acc.connected ? (
                <button
                  type="button"
                  disabled={metaBusy}
                  onClick={() => handleDisconnectMeta(acc.platform)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConnectingPlatform(acc.platform);
                    setMetaAccountIdInput(acc.externalAccountId ?? "");
                    setMetaTokenInput("");
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#702832]/30 bg-[#F8F5EE] px-3 py-1.5 text-xs font-semibold text-[#702832] hover:bg-[#702832] hover:text-white"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Connect {isFb ? "Page" : "Account"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Meta Connection Form Modal/Panel */}
      {connectingPlatform && (
        <form
          onSubmit={handleConnectMeta}
          className="rounded-2xl border border-[#B69252] bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-[#702832] capitalize">
              Connect Official Meta {connectingPlatform} Account
            </h2>
            <button
              type="button"
              onClick={() => setConnectingPlatform(null)}
              className="text-xs font-semibold text-[#78716C] hover:text-[#292524]"
            >
              Cancel
            </button>
          </div>
          <p className="text-xs text-[#78716C]">
            Credentials are verified directly against <code>graph.facebook.com</code> before saving. Missing permissions or invalid tokens will be rejected.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                {connectingPlatform === "facebook"
                  ? "Facebook Page ID *"
                  : "Instagram Business Account ID *"}
              </label>
              <input
                type="text"
                required
                value={metaAccountIdInput}
                onChange={(e) => setMetaAccountIdInput(e.target.value)}
                placeholder="e.g., 17841400008460056"
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Meta Graph API Access Token *
              </label>
              <input
                type="password"
                required
                value={metaTokenInput}
                onChange={(e) => setMetaTokenInput(e.target.value)}
                placeholder="Paste authorized Meta access token"
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={metaBusy}
              className="rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50"
            >
              {metaBusy ? "Verifying with Meta..." : "Verify & Connect"}
            </button>
          </div>
        </form>
      )}

      {/* Failed Post Alert Banner */}
      {failedPosts.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-300 bg-rose-50/70 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
            <div>
              <p className="font-serif text-sm font-bold text-rose-900">
                {failedPosts.length} Post(s) Failed to Publish
              </p>
              <p className="text-xs text-rose-800">
                &ldquo;{failedPosts[0].title}&rdquo; —{" "}
                {failedPosts[0].errorReason || "Meta authorization required."}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={publishingId === failedPosts[0].id}
            onClick={() => handlePublishNow(failedPosts[0].id)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-800 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-900 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                publishingId === failedPosts[0].id ? "animate-spin" : ""
              }`}
            />
            {publishingId === failedPosts[0].id ? "Retrying..." : "Retry Now"}
          </button>
        </div>
      )}

      {/* Post Composer + Live Preview */}
      {showComposer && (
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[#B69252]/40 bg-white p-6 shadow-sm xl:grid-cols-12">
          <form
            onSubmit={(e) =>
              handleCreatePost(isOwner ? "SCHEDULED" : "PENDING_APPROVAL", false, e)
            }
            className="space-y-4 xl:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E1D7] pb-3">
              <h2 className="font-serif text-lg font-bold text-[#702832]">
                Promotional Post Composer
              </h2>
              {selectedEvent && (
                <button
                  type="button"
                  onClick={handleFillFromPromoCopy}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#B69252] bg-[#F8F5EE] px-3 py-1 text-xs font-semibold text-[#702832] hover:bg-[#F5D7B9]/40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#B69252]" />
                  Insert Event Promo Copy
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Promote Event
                </label>
                <select
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                >
                  <option value="">General Organization Post</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Content Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as PostFormat)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                >
                  <option value="Post">Standard Post</option>
                  <option value="Poster Carousel">Poster Carousel</option>
                  <option value="Reel / Video">Reel / Short Video</option>
                  <option value="Story">24h Story</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Target Platforms
              </label>
              <div className="flex flex-wrap gap-2">
                {(["instagram", "facebook"] as SocialPlatform[]).map((p) => {
                  const active = platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                        active
                          ? "border-[#702832] bg-[#702832] text-white"
                          : "border-[#E8E1D7] bg-[#F8F5EE] text-[#78716C]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Post Title / Campaign Label *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Official Poster Reveal"
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Attach Photo, Poster, or Video
              </label>
              <select
                value={mediaAssetId}
                onChange={(e) => setMediaAssetId(e.target.value)}
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
              >
                <option value="">No attached media</option>
                {mediaAssets.map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.type.toUpperCase()}] {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Post Caption *
              </label>
              <textarea
                rows={3}
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write your promotional copy..."
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={hashtagsText}
                  onChange={(e) => setHashtagsText(e.target.value)}
                  placeholder="#Eventra #Events"
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Schedule Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Schedule Time
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#78716C]">
              Once the owner approves it, the post is published automatically at this date and time
              (organization time). If publishing fails, the author and owner are notified.
            </p>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E8E1D7] pt-3">
              {/* Scheduling or publishing directly is an approval, so it is owner-only. */}
              {isOwner ? (
                <>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Schedule Post
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreatePost("SCHEDULED", true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Publish via Meta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreatePost("PENDING_APPROVAL", false)}
                    className="rounded-xl border border-[#B69252] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832]"
                  >
                    Submit for Approval
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Approval
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCreatePost("DRAFT", false)}
                className="rounded-xl border border-[#E8E1D7] px-3.5 py-2 text-xs font-semibold text-[#78716C]"
              >
                Save Draft
              </button>
            </div>
          </form>

          {/* Live Social Preview */}
          <div className="xl:col-span-5">
            <div className="rounded-2xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#B69252]">
                Post Preview ({platforms.join(" · ")})
              </p>

              <div className="overflow-hidden rounded-xl border border-[#E8E1D7] bg-white shadow-xs">
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#702832] text-xs font-bold text-[#F5D7B9]">
                      EV
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#292524]">
                        {user?.organizationName || "Organization"}
                      </p>
                      <p className="text-[10px] text-[#78716C]">
                        {format} · {scheduledDate} {scheduledTime}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedMedia && (
                  <div className="relative aspect-[16/10] w-full bg-[#2a0a13]">
                    {selectedMedia.type === "video" ? (
                      <video
                        src={selectedMedia.url}
                        controls
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={selectedMedia.url}
                        alt="Post preview"
                        fill
                        unoptimized={!selectedMedia.url.startsWith("/")}
                        className="object-cover"
                      />
                    )}
                  </div>
                )}

                <div className="space-y-2 p-4 text-xs">
                  <p className="font-bold text-[#702832]">
                    {title || "Your post headline will appear here"}
                  </p>
                  <p className="whitespace-pre-line text-[#292524] leading-relaxed">
                    {caption ||
                      "Write your promotional caption on the left to preview how it looks."}
                  </p>
                  {hashtagsText && (
                    <p className="font-medium text-[#8c6a22]">{hashtagsText}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Queue Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "ALL", label: `All (${posts.length})` },
              {
                id: "SCHEDULED",
                label: `Scheduled (${
                  posts.filter((p) => p.status === "SCHEDULED").length
                })`,
              },
              {
                id: "PUBLISHED",
                label: `Published (${
                  posts.filter((p) => p.status === "PUBLISHED").length
                })`,
              },
              {
                id: "PENDING_APPROVAL",
                label: `In Review (${
                  posts.filter((p) => p.status === "PENDING_APPROVAL").length
                })`,
              },
              {
                id: "DRAFT",
                label: `Drafts (${
                  posts.filter((p) => p.status === "DRAFT").length
                })`,
              },
              {
                id: "FAILED",
                label: `Failed (${
                  posts.filter((p) => p.status === "FAILED").length
                })`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? "bg-[#702832] text-white"
                  : "bg-[#F8F5EE] text-[#78716C] hover:text-[#292524]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/admin/content-approval"
          className="text-xs font-semibold text-[#702832] hover:underline"
        >
          Go to Approval Queue →
        </Link>
      </div>

      {/* Queue List */}
      {loading ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C] shadow-xs">
          Loading posts...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center shadow-xs">
          <p className="font-serif text-lg font-bold text-[#702832]">
            No posts in this queue yet
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            Create a draft, submit a post for approval, or schedule content for your events.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs transition hover:border-[#B69252] lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E8E1D7] bg-[#2a0a13]">
                  {post.mediaUrl ? (
                    <Image
                      src={post.mediaUrl}
                      alt={post.title}
                      fill
                      unoptimized={!post.mediaUrl.startsWith("/")}
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#F5D7B9]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[post.status]
                      }`}
                    >
                      {STATUS_LABEL[post.status]}
                    </span>
                    <span className="rounded bg-[#F8F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#702832]">
                      {post.format}
                    </span>
                    <span className="text-[11px] font-medium text-[#78716C] capitalize">
                      {post.platforms.join(", ")}
                    </span>
                    {post.eventTitle && (
                      <span className="truncate text-[11px] font-semibold text-[#B69252]">
                        · {post.eventTitle}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-serif text-base font-bold text-[#292524]">
                    {post.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#78716C]">
                    {post.caption}
                  </p>

                  {post.status === "FAILED" && post.errorReason && (
                    <p className="mt-1.5 text-[11px] font-medium text-rose-700">
                      {post.errorReason}
                    </p>
                  )}

                  {post.status === "PUBLISHED" && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#702832]">
                      {post.metricsSynced ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5 text-[#B69252]" />
                            {post.engagement.reach.toLocaleString()} reach
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5 text-rose-600" />
                            {post.engagement.likes}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                            {post.engagement.comments}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                            {post.engagement.shares}
                          </span>
                        </>
                      ) : (
                        <span className="text-[#78716C] font-normal">
                          Published — run Sync Meta Insights to retrieve engagement metrics
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-end lg:self-center">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#F8F5EE] px-2.5 py-1.5 text-xs font-medium text-[#78716C]">
                  <CalendarDays className="h-3.5 w-3.5 text-[#B69252]" />
                  {post.scheduledDate} · {post.scheduledTime}
                </span>

                {(post.status === "SCHEDULED" ||
                  post.status === "DRAFT" ||
                  post.status === "FAILED") && (
                  <button
                    type="button"
                    disabled={publishingId === post.id}
                    onClick={() => handlePublishNow(post.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#702832] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50"
                  >
                    <Send className="h-3 w-3" />
                    {publishingId === post.id
                      ? "Publishing..."
                      : post.status === "FAILED"
                      ? "Retry Meta Publish"
                      : "Publish via Meta"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDeletePost(post.id)}
                  aria-label={`Delete ${post.title}`}
                  className="rounded-lg border border-transparent p-1.5 text-[#78716C] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
