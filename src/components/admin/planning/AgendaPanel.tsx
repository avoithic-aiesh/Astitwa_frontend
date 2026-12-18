"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Clock, MapPin, Plus, User } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import AgendaForm from "@/components/admin/planning/AgendaForm";
import { deleteAgendaItem, getAgenda } from "@/lib/agenda";
import { formatDate, formatTimeRange } from "@/lib/format";
import { AGENDA_TYPE_LABELS, type AgendaItem } from "@/lib/types";

type Props = {
  eventId: string;
  eventStartsAt: string;
  eventEndsAt: string;
  readOnly: boolean;
  onChanged: () => void | Promise<void>;
};

export default function AgendaPanel({
  eventId,
  eventStartsAt,
  eventEndsAt,
  readOnly,
  onChanged,
}: Props) {
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AgendaItem | null>(null);

  const [deletingItem, setDeletingItem] = useState<AgendaItem | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const deleteTitleId = useId();

  const loadAgenda = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAgenda(eventId);
      setItems(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load agenda items."
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadAgenda();
  }, [loadAgenda]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deletingItem) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setDeleteError("");
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        cancelDeleteRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [deletingItem]);

  async function handleSaved() {
    await loadAgenda();
    await onChanged();
  }

  async function handleConfirmDelete() {
    if (!deletingItem || deleting) return;
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteAgendaItem(eventId, deletingItem.id);
      setDeletingItem(null);
      await loadAgenda();
      await onChanged();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete agenda item."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Agenda
          </h2>
          <p className="text-sm text-muted">
            Schedule of sessions, activities, and breaks for this event.
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add agenda item</span>
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState message="Loading agenda items..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAgenda} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No agenda items yet"
          message={
            readOnly
              ? "No agenda items were added for this event."
              : "Add sessions, activities, or breaks to build the event schedule."
          }
        />
      ) : (
        <ol className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-border bg-background/50 p-4 sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {formatDate(item.startsAt)} ·{" "}
                        {formatTimeRange(item.startsAt, item.endsAt)}
                      </span>
                    </span>
                    <span className="rounded-full border border-rose-border bg-rose-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                      {AGENDA_TYPE_LABELS[item.itemType] ?? item.itemType}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-foreground">
                    {item.title}
                  </h3>

                  {(item.speakerName || item.location) && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
                      {item.speakerName && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                          <span>{item.speakerName}</span>
                        </span>
                      )}
                      {item.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                          <span>{item.location}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {item.description && (
                    <p className="whitespace-pre-line text-sm text-muted">
                      {item.description}
                    </p>
                  )}
                </div>

                {!readOnly && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setFormOpen(true);
                      }}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-red-200 bg-surface px-3.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      <AgendaForm
        open={formOpen}
        eventId={eventId}
        eventStartsAt={eventStartsAt}
        eventEndsAt={eventEndsAt}
        item={editingItem}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSaved={handleSaved}
      />

      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setDeletingItem(null);
        }}
        onClose={() => {
          if (deletingItem && !deleting) setDeletingItem(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/50 backdrop:backdrop-blur-xs"
      >
        <div className="space-y-4 p-5 sm:p-6">
          <h2 id={deleteTitleId} className="font-display text-xl font-bold text-foreground">
            Delete this agenda item?
          </h2>
          {deletingItem && (
            <p className="text-sm text-muted">
              &ldquo;{deletingItem.title}&rdquo; will be removed from the event
              agenda. This action cannot be undone.
            </p>
          )}
          {deleteError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {deleteError}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              ref={cancelDeleteRef}
              type="button"
              onClick={() => setDeletingItem(null)}
              disabled={deleting}
              className="min-h-11 cursor-pointer rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="min-h-11 cursor-pointer rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
