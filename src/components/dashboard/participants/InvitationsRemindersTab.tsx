"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Mail,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import type {
  GuestCategory,
  InvitationChannel,
  InvitationRecord,
  ReminderAudience,
  ReminderChannel,
  ReminderRule,
  ReminderTiming,
} from "@/types/participant-management";

interface InvitationsRemindersTabProps {
  eventTitle: string;
  /** Start of the event, to show when automatic reminders go out. */
  eventStartsAt?: string;
  invitations: InvitationRecord[];
  reminders: ReminderRule[];
  confirmedCount: number;
  pendingCount: number;
  onSendInvitations: (
    recipients: Array<{ name: string; email: string }>,
    options: {
      category: GuestCategory;
      channel: InvitationChannel;
      subject: string;
      message: string;
      addToGuestList: boolean;
    }
  ) => void;
  onToggleReminder: (ruleId: string) => void;
  onTriggerReminder: (ruleId: string, recipientCount: number) => void;
  onAddReminder: (rule: {
    title: string;
    timing: ReminderTiming;
    timingLabel: string;
    channel: ReminderChannel;
    audience: ReminderAudience;
    messagePreview: string;
    enabled: boolean;
  }) => void;
}

function formatSentAt(value: string | null): string {
  if (!value) return "Not triggered yet";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Automatic reminders go out this long before the event starts (mirrors the API).
const AUTO_SEND_OFFSET_HOURS: Partial<Record<ReminderTiming, number>> = {
  "72h_before": 72,
  "24h_before": 24,
  "2h_before": 2,
};

function describeDelivery(rule: ReminderRule, eventStartsAt?: string): string {
  const hours = AUTO_SEND_OFFSET_HOURS[rule.timing];
  if (!hours) return "Sent only when you press Send Reminder Now";
  const start = eventStartsAt ? new Date(eventStartsAt) : null;
  if (!start || Number.isNaN(start.getTime())) {
    return `Sends automatically ${hours} hours before the event`;
  }
  const sendAt = new Date(start.getTime() - hours * 3600 * 1000);
  const when = sendAt.toLocaleString("en-NP", { dateStyle: "medium", timeStyle: "short" });
  if (!rule.enabled) return `Paused. Would send automatically on ${when}`;
  return sendAt.getTime() > Date.now()
    ? `Sends automatically on ${when}`
    : "Automatic send time has passed (sent if the event is published and upcoming)";
}

export function InvitationsRemindersTab({
  eventTitle,
  eventStartsAt,
  invitations,
  reminders,
  confirmedCount,
  pendingCount,
  onSendInvitations,
  onToggleReminder,
  onTriggerReminder,
  onAddReminder,
}: InvitationsRemindersTabProps) {
  const [rawRecipients, setRawRecipients] = useState("");
  const [category, setCategory] = useState<GuestCategory>("VIP Guest");
  const [channel, setChannel] = useState<InvitationChannel>("Email + In-App");
  const [subject, setSubject] = useState(`You're Invited: ${eventTitle}`);
  const [message, setMessage] = useState(
    `Namaste! We are delighted to invite you to ${eventTitle}. Please confirm your RSVP through your Eventra guest pass.`
  );
  const [addToGuestList, setAddToGuestList] = useState(true);
  const [inviteError, setInviteError] = useState("");

  // Custom Reminder modal/inline builder
  const [showNewReminder, setShowNewReminder] = useState(false);
  const [remTitle, setRemTitle] = useState("");
  const [remTiming, setRemTiming] = useState<ReminderTiming>("24h_before");
  const [remChannel, setRemChannel] =
    useState<ReminderChannel>("Email + In-App");
  const [remAudience, setRemAudience] =
    useState<ReminderAudience>("All Confirmed");
  const [remMessage, setRemMessage] = useState("");

  function handleSendInvites(e: FormEvent) {
    e.preventDefault();
    setInviteError("");

    const tokens = rawRecipients
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed: Array<{ name: string; email: string }> = [];
    for (const token of tokens) {
      // Support "Full Name <email@domain>" or plain "email@domain"
      const angleMatch = token.match(/^(.*?)<([^>]+)>$/);
      const email = (angleMatch ? angleMatch[2] : token).trim();
      const name = (
        angleMatch ? angleMatch[1].trim() : email.split("@")[0]
      ).replace(/[._]/g, " ");
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        setInviteError(`Invalid email format: "${token}"`);
        return;
      }
      parsed.push({ name, email });
    }

    if (parsed.length === 0) {
      setInviteError("Enter at least one recipient email address.");
      return;
    }

    onSendInvitations(parsed, {
      category,
      channel,
      subject: subject.trim() || `Invitation: ${eventTitle}`,
      message: message.trim(),
      addToGuestList,
    });

    setRawRecipients("");
  }

  function handleCreateReminder(e: FormEvent) {
    e.preventDefault();
    if (!remTitle.trim()) return;
    const timingLabels: Record<ReminderTiming, string> = {
      "72h_before": "72 hours before event",
      "24h_before": "24 hours before event",
      "2h_before": "2 hours before start",
      custom: "Custom scheduled reminder",
    };

    onAddReminder({
      title: remTitle.trim(),
      timing: remTiming,
      timingLabel: timingLabels[remTiming],
      channel: remChannel,
      audience: remAudience,
      messagePreview:
        remMessage.trim() ||
        `Reminder for ${eventTitle}: please check your schedule and pass code.`,
      enabled: true,
    });

    setRemTitle("");
    setRemMessage("");
    setShowNewReminder(false);
  }

  function getAudienceCount(audience: ReminderAudience): number {
    if (audience === "Pending RSVPs") return Math.max(pendingCount, 1);
    return Math.max(confirmedCount, 1);
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left: Send Event Invitations & Tracking (6 cols) */}
      <div className="space-y-6 xl:col-span-6">
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E1D7] pb-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#702832]">
                Send Event Invitations
              </h2>
              <p className="text-xs text-[#78716C]">
                Invite VIP guests, speakers, or community members and track RSVPs.
              </p>
            </div>
            <Mail className="h-5 w-5 text-[#B69252]" />
          </div>

          <form onSubmit={handleSendInvites} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Recipients (comma or newline separated) *
              </label>
              <textarea
                rows={3}
                value={rawRecipients}
                onChange={(e) => setRawRecipients(e.target.value)}
                placeholder="anil@heritage.org.np, Maya Shrestha <maya@patan.org.np>"
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2.5 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Guest Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GuestCategory)}
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
                >
                  <option value="VIP Guest">VIP Guest</option>
                  <option value="Speaker">Speaker</option>
                  <option value="Participant">Participant</option>
                  <option value="Volunteer">Volunteer</option>
                  <option value="Media">Media</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Delivery Channel
                </label>
                <select
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as InvitationChannel)
                  }
                  className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
                >
                  <option value="Email + In-App">Email + In-App Alert</option>
                  <option value="Email">Email Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Invitation Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Invitation Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full resize-none rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-[#292524]">
              <input
                type="checkbox"
                checked={addToGuestList}
                onChange={(e) => setAddToGuestList(e.target.checked)}
                className="accent-[#702832]"
              />
              Automatically add recipients to the Guest List as &ldquo;Invited&rdquo;
            </label>

            {inviteError && (
              <p className="text-xs font-semibold text-rose-700">
                {inviteError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#702832] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-[#5C1E26]"
            >
              <Send className="h-4 w-4" />
              Dispatch Invitations
            </button>
          </form>
        </div>

        {/* Invitation Log */}
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-[#702832]">
              Sent Invitations Log ({invitations.length})
            </h3>
            <span className="text-[11px] text-[#78716C]">
              Frontend dispatch preview
            </span>
          </div>

          <div className="divide-y divide-[#E8E1D7]/70 max-h-80 overflow-y-auto">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-start justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-[#292524]">
                      {inv.recipientName}
                    </p>
                    <span className="rounded bg-[#F8F5EE] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#702832]">
                      {inv.rsvpCode}
                    </span>
                  </div>
                  <p className="truncate text-[#78716C]">
                    {inv.recipientEmail} · {inv.category}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#78716C]">
                    Sent {formatSentAt(inv.sentAt)} via {inv.channel}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    inv.status === "RSVP Confirmed"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : inv.status === "Opened"
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-blue-50 text-blue-700 border border-blue-200"
                  }`}
                >
                  {inv.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Automated Reminders & Notification Center Link (6 cols) */}
      <div className="space-y-6 xl:col-span-6">
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8E1D7] pb-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#702832]">
                Automated Reminders & Alerts
              </h2>
              <p className="text-xs text-[#78716C]">
                Schedule pre-event notifications and trigger instant reminder blasts.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowNewReminder((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B69252] bg-[#F8F5EE] px-3 py-1.5 text-xs font-semibold text-[#702832] hover:bg-[#F5D7B9]/40 self-start sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              New Reminder
            </button>
          </div>

          {showNewReminder && (
            <form
              onSubmit={handleCreateReminder}
              className="mt-4 space-y-3 rounded-xl border border-[#B69252]/40 bg-[#F8F5EE]/70 p-4"
            >
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Reminder title (e.g., Parking & Entry Gate Update)"
                className="w-full rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
              <div className="grid gap-2.5 sm:grid-cols-3">
                <select
                  value={remTiming}
                  onChange={(e) =>
                    setRemTiming(e.target.value as ReminderTiming)
                  }
                  className="rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="72h_before">72 hours before</option>
                  <option value="24h_before">24 hours before</option>
                  <option value="2h_before">2 hours before</option>
                  <option value="custom">Custom blast</option>
                </select>
                <select
                  value={remAudience}
                  onChange={(e) =>
                    setRemAudience(e.target.value as ReminderAudience)
                  }
                  className="rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="All Confirmed">All Confirmed</option>
                  <option value="Pending RSVPs">Pending RSVPs</option>
                  <option value="VIP Guests">VIP Guests</option>
                </select>
                <select
                  value={remChannel}
                  onChange={(e) =>
                    setRemChannel(e.target.value as ReminderChannel)
                  }
                  className="rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="Email + In-App">Email + In-App</option>
                  <option value="In-App">In-App Only</option>
                  <option value="Email">Email Only</option>
                </select>
              </div>
              <p className="text-[11px] text-[#78716C]">
                Email goes only to people who allow email notifications in their profile and have an Eventra account.
              </p>
              <textarea
                rows={2}
                value={remMessage}
                onChange={(e) => setRemMessage(e.target.value)}
                placeholder="Reminder message body..."
                className="w-full resize-none rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewReminder(false)}
                  className="rounded-lg border border-[#E8E1D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#78716C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#702832] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Save Rule
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 space-y-3">
            {reminders.map((rule) => {
              const recipientCount = getAudienceCount(rule.audience);
              return (
                <div
                  key={rule.id}
                  className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/40 p-4 transition hover:border-[#B69252]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#702832] border border-[#E8E1D7]">
                          <CalendarClock className="h-3 w-3 text-[#B69252]" />
                          {rule.timingLabel}
                        </span>
                        <span className="rounded-md bg-[#B69252]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8c6a22]">
                          {rule.audience}
                        </span>
                      </div>

                      <h4 className="mt-2 font-serif text-sm font-bold text-[#292524]">
                        {rule.title}
                      </h4>
                      <p className="mt-1 text-xs text-[#78716C]">
                        {rule.messagePreview}
                      </p>
                      <p className="mt-1.5 text-[11px] font-medium text-[#8c6a22]">
                        {describeDelivery(rule, eventStartsAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleReminder(rule.id)}
                      aria-pressed={rule.enabled}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        rule.enabled
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {rule.enabled ? "Active" : "Paused"}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1D7]/70 pt-2.5 text-[11px] text-[#78716C]">
                    <span>
                      {rule.channel} · {rule.sentCount} sent · Last:{" "}
                      {formatSentAt(rule.lastSentAt)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onTriggerReminder(rule.id, recipientCount)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#702832] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#5C1E26]"
                    >
                      <Bell className="h-3 w-3" />
                      Send Reminder Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Link to live Notifications inbox */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#B69252]/40 bg-gradient-to-r from-[#FDF4F5] to-[#FFFFFF] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#702832] text-[#F5D7B9]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold text-[#702832]">
                In-App Notifications Center
              </h3>
              <p className="text-xs text-[#78716C]">
                Registration alerts created by the backend API appear in your live Notifications inbox.
              </p>
            </div>
          </div>

          <Link
            href="/admin/notifications"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#702832] px-4 py-2 text-xs font-semibold text-[#702832] transition hover:bg-[#702832] hover:text-white"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Open Inbox
          </Link>
        </div>
      </div>
    </div>
  );
}
