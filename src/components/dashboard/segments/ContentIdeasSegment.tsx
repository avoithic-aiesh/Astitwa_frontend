"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Lightbulb, Plus, Trash2 } from "lucide-react";
import {
  createContentIdea,
  deleteContentIdea,
  getContentIdeas,
  updateContentIdeaStatus,
} from "@/lib/contentStore";
import { getAdminEvents } from "@/lib/admin";
import type { ContentIdeaItem } from "@/types/content-promotion";
import type { Event } from "@/lib/types";
import { useAuth } from "@/components/auth/AuthContext";
import { isOrganizationOwner } from "@/lib/roles";

export function ContentIdeasSegment() {
  const { user } = useAuth();
  // Only the organization owner may mark ideas as approved.
  const isOwner = isOrganizationOwner(user);
  const [ideas, setIdeas] = useState<ContentIdeaItem[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [eventId, setEventId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ideaList, eventList] = await Promise.all([
        getContentIdeas(),
        getAdminEvents(),
      ]);
      setIdeas(ideaList);
      setEvents(eventList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load content ideas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createContentIdea({
        title: title.trim(),
        notes: notes.trim(),
        eventId: eventId || undefined,
      });
      setIdeas((prev) => [created, ...prev]);
      setTitle("");
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save idea.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(
    id: string,
    status: ContentIdeaItem["status"]
  ) {
    setError(null);
    try {
      const updated = await updateContentIdeaStatus(id, status);
      setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update idea.");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await deleteContentIdea(id);
      setIdeas((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete idea.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <h1 className="font-serif text-2xl font-bold text-[#702832]">
          Content Ideas Board
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
          Capture and review campaign topics tied to your organization&apos;s events.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Content idea headline..."
          className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:col-span-4 sm:text-sm"
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Angle / notes..."
          className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:col-span-4 sm:text-sm"
        />
        <select
          aria-label="Linked event"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs font-semibold sm:col-span-2"
        >
          <option value="">General</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50 sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Idea
        </button>
      </form>

      {loading ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C]">
          Loading content ideas...
        </div>
      ) : ideas.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-12 text-center shadow-xs">
          <Lightbulb className="mx-auto h-10 w-10 text-[#B69252]" />
          <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
            No content ideas saved yet
          </h3>
          <p className="mt-1 text-xs text-[#78716C]">
            Add an editorial topic above to plan upcoming social promotions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ideas.map((idea) => (
            <div
              key={idea.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#F8F5EE] px-2.5 py-0.5 text-[11px] font-bold text-[#702832]">
                    {idea.status.replace(/_/g, " ")}
                  </span>
                  {idea.eventTitle && (
                    <span className="text-[11px] font-semibold text-[#B69252]">
                      {idea.eventTitle}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-serif text-base font-bold text-[#292524]">
                  {idea.title}
                </h3>
                {idea.notes && (
                  <p className="mt-1 text-xs text-[#78716C]">{idea.notes}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E8E1D7]/70 pt-3">
                <select
                  aria-label={`Status for ${idea.title}`}
                  value={idea.status}
                  onChange={(e) =>
                    handleStatusChange(
                      idea.id,
                      e.target.value as ContentIdeaItem["status"]
                    )
                  }
                  className="rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="IDEA">Draft Idea</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option
                    value="APPROVED"
                    disabled={!isOwner && idea.status !== "APPROVED"}
                  >
                    {isOwner ? "Approved" : "Approved (owner only)"}
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(idea.id)}
                  aria-label={`Delete ${idea.title}`}
                  className="rounded-lg p-1.5 text-[#78716C] hover:bg-rose-50 hover:text-rose-700"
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
