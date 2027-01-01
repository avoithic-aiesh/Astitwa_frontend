"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  MailOpen,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/lib/notifications";

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function NotificationsSegment({
  isAdminView = true,
}: {
  isAdminView?: boolean;
}) {
  const { user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL");
  const [busy, setBusy] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      setLoadError("Please sign in to view your notifications.");
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const data = await getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setNotifications([]);
      setUnreadCount(0);
      setLoadError(
        err instanceof Error ? err.message : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    loadNotifications();
  }, [authLoading, loadNotifications]);

  async function handleMarkRead(id: string) {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id
            ? { ...n, isRead: true, read: true, readAt: new Date().toISOString() }
            : n
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not mark notification read."
      );
    }
  }

  async function handleMarkAllRead() {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, read: true, readAt: n.readAt ?? now }))
      );
      setUnreadCount(0);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not mark notifications read."
      );
    } finally {
      setBusy(false);
    }
  }

  const filtered = notifications.filter((n) => {
    const isRead = n.isRead || n.read;
    if (filter === "UNREAD") return !isRead;
    if (filter === "READ") return isRead;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl font-bold text-[#702832]">
              Notifications &amp; Reminders
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#D3544D] px-2.5 py-0.5 text-xs font-bold text-white">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Live registration alerts, task assignments, content approvals, and event reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminView && (
            <Link
              href="/admin/participants"
              className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832] hover:border-[#B69252]"
            >
              Manage Invitations &amp; Reminders
            </Link>
          )}

          <button
            type="button"
            disabled={busy || unreadCount === 0}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E1D7] bg-white px-5 py-3 shadow-xs">
        <div className="flex rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] p-1 text-xs font-semibold">
          {(["ALL", "UNREAD", "READ"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 transition ${
                filter === tab
                  ? "bg-[#702832] text-white"
                  : "text-[#78716C] hover:text-[#292524]"
              }`}
            >
              {tab === "ALL"
                ? `All (${notifications.length})`
                : tab === "UNREAD"
                ? `Unread (${unreadCount})`
                : `Read (${Math.max(0, notifications.length - unreadCount)})`}
            </button>
          ))}
        </div>

        <span className="text-xs text-[#78716C]">
          Generated from real application events
        </span>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadNotifications}
            className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Notification List */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#78716C]">
            Loading notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-[#B69252]/70" />
            <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
              You&apos;re all caught up!
            </h3>
            <p className="mt-1 text-xs text-[#78716C]">
              Notifications appear here automatically when registrations, task assignments, approvals, or event reminders occur.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E1D7]">
            {filtered.map((item) => {
              const isRead = item.isRead || item.read;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 p-5 transition sm:flex-row sm:items-center sm:justify-between ${
                    isRead ? "bg-white" : "bg-[#FDF4F5]/60"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isRead
                          ? "bg-[#F8F5EE] text-[#78716C]"
                          : "bg-[#702832] text-[#F5D7B9]"
                      }`}
                    >
                      {isRead ? (
                        <MailOpen className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </div>

                    <div>
                      <p
                        className={`text-sm ${
                          isRead
                            ? "font-medium text-[#292524]"
                            : "font-semibold text-[#702832]"
                        }`}
                      >
                        {item.message}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#78716C]">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-[#B69252]" />
                          {formatDateTime(item.createdAt)}
                        </span>
                        {item.eventId && (
                          <Link
                            href={`/events/${encodeURIComponent(item.eventId)}`}
                            className="font-semibold text-[#702832] hover:underline"
                          >
                            View Event →
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E8E1D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#702832] hover:border-[#702832] self-start sm:self-auto"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Read
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
