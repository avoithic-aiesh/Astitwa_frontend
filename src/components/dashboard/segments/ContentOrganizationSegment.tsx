"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Plus,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { getAdminEvents, updateEvent } from "@/lib/admin";
import {
  addMediaAsset,
  deleteMediaAsset,
  getMediaAssets,
  getPromoCopyForEvent,
  savePromoCopy,
  setFeaturedPoster,
} from "@/lib/contentStore";
import type { Event } from "@/lib/types";
import type {
  MediaAsset,
  MediaAssetType,
  PromoCopyRecord,
} from "@/types/content-promotion";

type ActiveTab = "media" | "copy";

interface ContentOrganizationSegmentProps {
  initialEventId?: string;
}

export function ContentOrganizationSegment({
  initialEventId,
}: ContentOrganizationSegmentProps) {
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>("media");
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialEventId ?? ""
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Media Library state
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [typeFilter, setTypeFilter] = useState<"all" | MediaAssetType>("all");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  // Upload / New Asset Modal state
  const [assetTitle, setAssetTitle] = useState("");
  const [assetType, setAssetType] = useState<MediaAssetType>("poster");
  const [assetEventId, setAssetEventId] = useState("");
  const [assetUrl, setAssetUrl] = useState("");
  const [assetTags, setAssetTags] = useState("promo, heritage");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Promo Copy state
  const [promoCopy, setPromoCopy] = useState<PromoCopyRecord | null>(null);
  const [savingCopy, setSavingCopy] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const loadStudio = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [assetList, eventList] = await Promise.all([
        getMediaAssets(),
        getAdminEvents(),
      ]);
      setAssets(assetList);
      setEvents(eventList);
      if (eventList.length > 0) {
        setSelectedEventId((prev) =>
          prev && eventList.some((e) => e.id === prev) ? prev : eventList[0].id
        );
        setAssetEventId((prev) => prev || eventList[0].id);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load content studio."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    loadStudio();
  }, [authLoading, user, loadStudio]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0] ?? null,
    [events, selectedEventId]
  );

  useEffect(() => {
    if (!selectedEvent) {
      setPromoCopy(null);
      return;
    }
    let cancelled = false;
    getPromoCopyForEvent(selectedEvent.id)
      .then((existing) => {
        if (cancelled) return;
        setPromoCopy(
          existing ?? {
            eventId: selectedEvent.id,
            headline: selectedEvent.title,
            shortTeaser: "",
            fullDescription: selectedEvent.description ?? "",
            instagramCaption: "",
            facebookPost: "",
            callToAction: "",
            hashtags: [],
            updatedAt: new Date().toISOString(),
          }
        );
      })
      .catch(() => {
        if (!cancelled) {
          setPromoCopy({
            eventId: selectedEvent.id,
            headline: selectedEvent.title,
            shortTeaser: "",
            fullDescription: selectedEvent.description ?? "",
            instagramCaption: "",
            facebookPost: "",
            callToAction: "",
            hashtags: [],
            updatedAt: new Date().toISOString(),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEvent]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (eventFilter !== "all" && item.eventId !== eventFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.eventTitle.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [assets, typeFilter, eventFilter, searchQuery]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");

    if (file.type.startsWith("video/")) {
      // Preview local video via Data/Object URL (note: object URLs are session-scoped)
      const objectUrl = URL.createObjectURL(file);
      setAssetType("video");
      setAssetUrl(objectUrl);
      if (!assetTitle.trim()) {
        setAssetTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
      e.target.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image (JPG, PNG, WebP, GIF) or video file.");
      return;
    }

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const body = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !body.url) {
        throw new Error(body.error ?? "Upload failed.");
      }
      setAssetUrl(body.url);
      if (!assetTitle.trim()) {
        setAssetTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
      showToast("Image uploaded to Eventra media storage!");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload image."
      );
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  }

  async function handleAddAssetSubmit(e: FormEvent) {
    e.preventDefault();
    setUploadError("");

    if (!assetTitle.trim()) {
      setUploadError("Please provide a title for the asset.");
      return;
    }
    if (!assetUrl.trim()) {
      setUploadError("Upload a file or paste an asset URL.");
      return;
    }

    const targetEvent =
      events.find((ev) => ev.id === assetEventId) ?? selectedEvent;

    try {
      const created = await addMediaAsset({
        eventId: targetEvent?.id || undefined,
        title: assetTitle.trim(),
        type: assetType,
        url: assetUrl.trim(),
        sizeLabel: assetType === "video" ? "Video asset" : "Uploaded asset",
        tags: assetTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });

      setAssets((prev) => [created, ...prev]);
      setAssetTitle("");
      setAssetUrl("");
      setShowAddModal(false);
      showToast(`Added "${created.title}" to media library!`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not save media asset."
      );
    }
  }

  async function handleSetFeaturedPoster(asset: MediaAsset) {
    if (!asset.eventId) return;
    try {
      const next = await setFeaturedPoster(asset.id, asset.eventId);
      setAssets(next);

      if (user && /^https?:\/\//i.test(asset.url)) {
        await updateEvent(asset.eventId, { imageUrl: asset.url });
        showToast("Event cover poster updated in database & media library!");
        return;
      }
      showToast(
        `Set "${asset.title}" as featured poster for ${asset.eventTitle}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not set featured poster."
      );
    }
  }

  async function handleDeleteAsset(id: string) {
    try {
      await deleteMediaAsset(id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
      showToast("Media asset removed.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not delete asset.");
    }
  }

  function handleGeneratePromoCopy() {
    if (!selectedEvent || !promoCopy) return;
    const dateStr = new Date(selectedEvent.startsAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const slugTag =
      "#" +
      selectedEvent.title
        .replace(/[^a-zA-Z0-9 ]/g, "")
        .split(" ")
        .slice(0, 2)
        .join("");

    setPromoCopy({
      ...promoCopy,
      headline: `${selectedEvent.title} — Live at ${selectedEvent.venue}`,
      shortTeaser: `Join us on ${dateStr} at ${selectedEvent.venue} for ${selectedEvent.title}. Limited capacity (${selectedEvent.capacity} seats).`,
      instagramCaption: `Save the date! ${selectedEvent.title} comes alive on ${dateStr} at ${selectedEvent.venue}. Tap the link in bio to reserve your Eventra pass before seats fill!`,
      facebookPost: `Namaste community!\n\nWe warmly invite you to "${selectedEvent.title}" on ${dateStr} at ${selectedEvent.venue}.\n\n${promoCopy.fullDescription || selectedEvent.description || "Celebrate culture, connection, and heritage with us."}\n\nRegister now to get your digital check-in pass!`,
      hashtags: ["#EventraNepal", "#CulturalEvents", slugTag, "#Community"],
    });
    showToast("Generated tailored promotional copy from event details!");
  }

  async function handleSavePromoCopy(e: FormEvent) {
    e.preventDefault();
    if (!promoCopy || !selectedEvent) return;
    setSavingCopy(true);

    try {
      const saved = await savePromoCopy(promoCopy);
      setPromoCopy(saved);

      await updateEvent(selectedEvent.id, {
        description: promoCopy.fullDescription,
      });
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === selectedEvent.id
            ? { ...ev, description: promoCopy.fullDescription }
            : ev
        )
      );
      showToast("Event description synced to database & promo copy saved!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save promotional copy."
      );
    } finally {
      setSavingCopy(false);
    }
  }

  async function handleCopyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label} to clipboard.`);
    } catch {
      showToast("Copy unavailable in this browser context.");
    }
  }

  const counts = useMemo(
    () => ({
      all: assets.length,
      poster: assets.filter((a) => a.type === "poster").length,
      photo: assets.filter((a) => a.type === "photo").length,
      video: assets.filter((a) => a.type === "video").length,
    }),
    [assets]
  );

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#F5D7B9]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-2xl font-bold text-[#702832]">
                Content & Media Studio
              </h1>
              <span className="rounded-full border border-[#B69252]/40 bg-[#F8F5EE] px-2.5 py-0.5 text-[11px] font-bold text-[#8c6a22]">
                Descriptions · Posters · Photos · Videos
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
              Manage promotional posters, photos, and videos alongside event descriptions and social copy templates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/post-scheduling"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832] hover:border-[#B69252]"
            >
              <Send className="h-3.5 w-3.5" />
              Open Social Publisher
            </Link>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26]"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Media / Poster
            </button>
          </div>
        </div>

        {/* Workspace Switcher */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E8E1D7] pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("media")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "media"
                ? "bg-[#702832] text-white shadow-xs"
                : "border border-[#E8E1D7] bg-[#F8F5EE]/60 text-[#292524] hover:border-[#B69252]"
            }`}
          >
            <Layers className="h-4 w-4" />
            Photo, Video & Poster Library ({assets.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("copy")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "copy"
                ? "bg-[#702832] text-white shadow-xs"
                : "border border-[#E8E1D7] bg-[#F8F5EE]/60 text-[#292524] hover:border-[#B69252]"
            }`}
          >
            <FileText className="h-4 w-4" />
            Event Descriptions & Promo Copy
          </button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          {loadError}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C] shadow-xs">
          Loading media library &amp; promotional copy...
        </div>
      )}

      {/* TAB 1: Photo, Video & Poster Library */}
      {!loading && activeTab === "media" && (
        <div className="space-y-5">
          {/* Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `All (${counts.all})` },
                  { id: "poster", label: `Posters (${counts.poster})` },
                  { id: "photo", label: `Photos (${counts.photo})` },
                  { id: "video", label: `Videos (${counts.video})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    typeFilter === tab.id
                      ? "bg-[#702832] text-white"
                      : "bg-[#F8F5EE] text-[#78716C] hover:text-[#292524]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                aria-label="Filter by event"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs font-semibold text-[#292524] focus:border-[#702832] focus:outline-none"
              >
                <option value="all">All Events</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title or tag..."
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] py-2 pl-9 pr-3 text-xs text-[#292524] focus:border-[#702832] focus:outline-none sm:w-56"
                />
              </div>
            </div>
          </div>

          {/* Asset Grid */}
          {filteredAssets.length === 0 ? (
            <div className="rounded-2xl border border-[#E8E1D7] bg-white p-12 text-center shadow-xs">
              <ImageIcon className="mx-auto h-10 w-10 text-[#B69252]" />
              <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
                No media assets match your filter
              </h3>
              <p className="mt-1 text-xs text-[#78716C]">
                Upload a poster, photo, or video to start building event promotional assets.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAssets.map((asset) => (
                <article
                  key={asset.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs transition hover:border-[#B69252] hover:shadow-md"
                >
                  {/* Visual Preview */}
                  <div
                    onClick={() => setPreviewAsset(asset)}
                    className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-[#2a0a13]"
                  >
                    {asset.type === "video" ? (
                      <video
                        src={asset.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={asset.url}
                        alt={asset.title}
                        fill
                        unoptimized={!asset.url.startsWith("/")}
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}

                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                        {asset.type === "video" ? (
                          <Film className="h-3 w-3 text-[#F5D7B9]" />
                        ) : (
                          <ImageIcon className="h-3 w-3 text-[#F5D7B9]" />
                        )}
                        {asset.type}
                      </span>
                      {asset.featuredPoster && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#702832] px-2 py-0.5 text-[10px] font-bold text-[#F5D7B9]">
                          <Star className="h-3 w-3 fill-current" />
                          Event Cover
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col p-4">
                    <p className="truncate text-[11px] font-semibold text-[#B69252]">
                      {asset.eventTitle}
                    </p>
                    <h3 className="mt-0.5 font-serif text-base font-bold text-[#292524] line-clamp-1">
                      {asset.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-[#78716C]">
                      {asset.dimensions || asset.duration || "Media"} ·{" "}
                      {asset.sizeLabel}
                    </p>

                    {asset.tags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {asset.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-[#F8F5EE] px-2 py-0.5 text-[10px] font-medium text-[#78716C]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1D7]/70 pt-3 mt-4">
                      <div className="flex items-center gap-1.5">
                        {asset.type !== "video" && !asset.featuredPoster && (
                          <button
                            type="button"
                            onClick={() => handleSetFeaturedPoster(asset)}
                            className="rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-1 text-[11px] font-semibold text-[#702832] hover:border-[#B69252]"
                          >
                            Set as Cover
                          </button>
                        )}
                        <Link
                          href={`/admin/post-scheduling?eventId=${encodeURIComponent(
                            asset.eventId
                          )}&mediaId=${encodeURIComponent(asset.id)}`}
                          className="rounded-lg bg-[#702832] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#5C1E26]"
                        >
                          Use in Post
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteAsset(asset.id)}
                        aria-label={`Delete ${asset.title}`}
                        className="rounded-lg p-1.5 text-[#78716C] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Event Descriptions & Promotional Copy */}
      {!loading && activeTab === "copy" && !selectedEvent && (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-xs text-[#78716C] shadow-xs">
          Create an event first to manage event descriptions and promotional copy.
        </div>
      )}

      {!loading && activeTab === "copy" && selectedEvent && promoCopy && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleSavePromoCopy}
            className="space-y-5 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs xl:col-span-7"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8E1D7] pb-4">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#702832]">
                  Event Description & Copy Editor
                </h2>
                <p className="text-xs text-[#78716C]">
                  Craft event descriptions and platform-specific promotional copy.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Select event for copy editing"
                  value={selectedEvent.id}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="max-w-[220px] rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-1.5 text-xs font-semibold text-[#702832]"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleGeneratePromoCopy}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#B69252] bg-[#F8F5EE] px-3 py-1.5 text-xs font-semibold text-[#702832] hover:bg-[#F5D7B9]/40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#B69252]" />
                  Auto-Draft
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#78716C]">
                Campaign Headline
              </label>
              <input
                type="text"
                value={promoCopy.headline}
                onChange={(e) =>
                  setPromoCopy({ ...promoCopy, headline: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm font-medium text-[#292524] focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Official Event Description
                </label>
                <span className="text-[11px] text-[#78716C]">
                  {promoCopy.fullDescription.length} chars
                </span>
              </div>
              <textarea
                rows={4}
                value={promoCopy.fullDescription}
                onChange={(e) =>
                  setPromoCopy({
                    ...promoCopy,
                    fullDescription: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2.5 text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Instagram Caption
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      "Instagram caption",
                      `${promoCopy.instagramCaption}\n\n${promoCopy.hashtags.join(" ")}`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#702832] hover:underline"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <textarea
                rows={3}
                value={promoCopy.instagramCaption}
                onChange={(e) =>
                  setPromoCopy({
                    ...promoCopy,
                    instagramCaption: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Facebook Promotional Post
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText("Facebook post", promoCopy.facebookPost)
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#702832] hover:underline"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <textarea
                rows={3}
                value={promoCopy.facebookPost}
                onChange={(e) =>
                  setPromoCopy({ ...promoCopy, facebookPost: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Call to Action
                </label>
                <input
                  type="text"
                  value={promoCopy.callToAction}
                  onChange={(e) =>
                    setPromoCopy({ ...promoCopy, callToAction: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#78716C]">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={promoCopy.hashtags.join(" ")}
                  onChange={(e) =>
                    setPromoCopy({
                      ...promoCopy,
                      hashtags: e.target.value
                        .split(/\s+/)
                        .map((h) => (h.startsWith("#") || !h ? h : `#${h}`))
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E1D7] pt-4">
              <Link
                href={`/admin/post-scheduling?eventId=${encodeURIComponent(
                  selectedEvent.id
                )}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#702832] px-4 py-2 text-xs font-semibold text-[#702832] hover:bg-[#FDF4F5]"
              >
                <Send className="h-3.5 w-3.5" />
                Use Copy in Social Post
              </Link>

              <button
                type="submit"
                disabled={savingCopy}
                className="rounded-xl bg-[#702832] px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#5C1E26] disabled:opacity-60"
              >
                {savingCopy ? "Saving..." : "Save Description & Promo Copy"}
              </button>
            </div>
          </form>

          {/* Right: Live Promo Snippet Card */}
          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl border border-[#B69252]/40 bg-white p-6 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B69252]">
                Event Promo Summary Card
              </p>
              <h3 className="mt-2 font-serif text-xl font-bold text-[#702832]">
                {promoCopy.headline}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#78716C]">
                {promoCopy.shortTeaser}
              </p>

              <div className="mt-4 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/70 p-4 text-xs text-[#292524]">
                <p className="font-bold text-[#702832]">Full Event Description</p>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[#665355]">
                  {promoCopy.fullDescription || "No description entered yet."}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {promoCopy.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#FDF4F5] px-2.5 py-0.5 text-xs font-semibold text-[#702832]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-4 rounded-xl bg-[#702832] px-4 py-2.5 text-center text-xs font-bold text-[#F5D7B9]">
                {promoCopy.callToAction}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload / Add Media Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E8E1D7] pb-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-[#702832]">
                  Add Photo, Video, or Poster
                </h3>
                <p className="text-xs text-[#78716C]">
                  Upload an image file or attach a hosted poster/video URL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-[#78716C] hover:bg-[#F8F5EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddAssetSubmit} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Asset Type
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) =>
                      setAssetType(e.target.value as MediaAssetType)
                    }
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                  >
                    <option value="poster">Event Poster</option>
                    <option value="photo">Event Photo</option>
                    <option value="video">Promo Video / Reel</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Linked Event
                  </label>
                  <select
                    value={assetEventId}
                    onChange={(e) => setAssetEventId(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Asset Title *
                </label>
                <input
                  type="text"
                  required
                  value={assetTitle}
                  onChange={(e) => setAssetTitle(e.target.value)}
                  placeholder="e.g., Indra Jatra Main Stage Poster"
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>

              <div className="rounded-xl border border-dashed border-[#B69252]/60 bg-[#F8F5EE]/50 p-4 text-center">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingFile ? "Uploading..." : "Choose Image or Video File"}
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploadingFile}
                  />
                </label>
                <p className="mt-1.5 text-[11px] text-[#78716C]">
                  Images upload to `/uploads/`; videos preview directly in-browser.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Or Paste Hosted Media URL *
                </label>
                <input
                  type="text"
                  required
                  value={assetUrl}
                  onChange={(e) => setAssetUrl(e.target.value)}
                  placeholder="https://... or /images/hero-festival.jpg"
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={assetTags}
                  onChange={(e) => setAssetTags(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>

              {uploadError && (
                <p className="text-xs font-semibold text-rose-700">
                  {uploadError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#E8E1D7] px-4 py-2 text-xs font-semibold text-[#78716C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingFile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewAsset(null);
          }}
        >
          <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8E1D7] px-5 py-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#B69252]">
                  {previewAsset.type} · {previewAsset.eventTitle}
                </p>
                <h3 className="font-serif text-lg font-bold text-[#702832]">
                  {previewAsset.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                aria-label="Close preview"
                className="rounded-full p-1.5 text-[#78716C] hover:bg-[#F8F5EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex max-h-[70vh] items-center justify-center bg-[#140509] p-4">
              {previewAsset.type === "video" ? (
                <video
                  src={previewAsset.url}
                  controls
                  autoPlay
                  className="max-h-[62vh] w-full rounded-lg"
                />
              ) : (
                <div className="relative h-[55vh] w-full">
                  <Image
                    src={previewAsset.url}
                    alt={previewAsset.title}
                    fill
                    unoptimized={!previewAsset.url.startsWith("/")}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
