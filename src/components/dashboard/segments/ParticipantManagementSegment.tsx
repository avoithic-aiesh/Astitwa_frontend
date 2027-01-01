"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  getAdminEvents,
  getEventRegistrations,
  updateRegistrationAttendance,
  type AdminRegistration,
} from "@/lib/admin";
import {
  addCustomReminder,
  addEventGuest,
  getEventFormConfig,
  getEventGuests,
  getEventInvitations,
  getEventReminders,
  getEventSubmissions,
  getPassCode,
  removeLocalGuest,
  saveEventFormConfig,
  sendEventInvitations,
  toggleReminderRule,
  triggerReminderBlast,
  updateGuestRecord,
  updateRegisteredUserOverride,
} from "@/lib/participantStore";
import type { Event } from "@/lib/types";
import type {
  EventRegistrationFormConfig,
  GuestCategory,
  InvitationChannel,
  InvitationRecord,
  LocalGuestEntry,
  ParticipantSubmission,
  ReminderRule,
  RsvpStatus,
  UnifiedParticipant,
} from "@/types/participant-management";
import { GuestListRsvpTab } from "@/components/dashboard/participants/GuestListRsvpTab";
import { AttendanceCheckInTab } from "@/components/dashboard/participants/AttendanceCheckInTab";
import { CustomFormBuilderTab } from "@/components/dashboard/participants/CustomFormBuilderTab";
import { InvitationsRemindersTab } from "@/components/dashboard/participants/InvitationsRemindersTab";

type ActiveTab = "guests" | "attendance" | "form" | "invitations";

interface ParticipantManagementSegmentProps {
  initialEventId?: string;
}

function formatEventDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date TBD";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function ParticipantManagementSegment({
  initialEventId,
}: ParticipantManagementSegmentProps) {
  const { user, loading: authLoading } = useAuth();

  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initialEventId ?? ""
  );
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [apiRegistrations, setApiRegistrations] = useState<AdminRegistration[]>(
    []
  );
  const [submissions, setSubmissions] = useState<
    Array<
      ParticipantSubmission & {
        email: string;
        rsvpStatus?: RsvpStatus;
        category?: GuestCategory;
      }
    >
  >([]);
  const [localGuests, setLocalGuests] = useState<LocalGuestEntry[]>([]);
  const [formConfig, setFormConfig] =
    useState<EventRegistrationFormConfig | null>(null);
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRule[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("guests");
  const [updatingCheckInId, setUpdatingCheckInId] = useState<string | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const loadEvents = useCallback(async () => {
    if (!user) return;
    setLoadingEvents(true);
    setLoadError(null);
    try {
      const list = await getAdminEvents();
      setEvents(list);
      if (list.length > 0) {
        setSelectedEventId((prev) =>
          prev && list.some((e) => e.id === prev) ? prev : list[0].id
        );
      } else {
        setSelectedEventId("");
      }
    } catch (err) {
      setEvents([]);
      setLoadError(
        err instanceof Error ? err.message : "Could not load organization events."
      );
    } finally {
      setLoadingEvents(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoadingEvents(false);
      setLoadError("Please sign in as an organization admin.");
      return;
    }
    loadEvents();
  }, [authLoading, user, loadEvents]);

  const loadEventDetails = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setLoadingDetails(true);
    setLoadError(null);
    try {
      const [regs, subs, guests, cfg, invs, rems] = await Promise.all([
        getEventRegistrations(eventId),
        getEventSubmissions(eventId),
        getEventGuests(eventId),
        getEventFormConfig(eventId),
        getEventInvitations(eventId),
        getEventReminders(eventId),
      ]);
      setApiRegistrations(regs);
      setSubmissions(subs);
      setLocalGuests(guests);
      setFormConfig(cfg);
      setInvitations(invs);
      setReminders(rems);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Could not load participant records for this event."
      );
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedEventId || !user) return;
    loadEventDetails(selectedEventId);
  }, [selectedEventId, user, loadEventDetails]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0] ?? null,
    [events, selectedEventId]
  );

  const unifiedParticipants = useMemo<UnifiedParticipant[]>(() => {
    if (!selectedEventId) return [];
    const subMap = new Map(
      submissions.map((s) => [s.email.trim().toLowerCase(), s])
    );

    const apiItems: UnifiedParticipant[] = apiRegistrations.map((reg) => {
      const sub = subMap.get(reg.user.email.trim().toLowerCase());
      return {
        id: reg.id,
        fullName: reg.user.fullName,
        email: reg.user.email,
        phone: sub?.phone,
        category: sub?.category ?? "Participant",
        rsvpStatus: sub?.rsvpStatus ?? "CONFIRMED",
        attended: reg.attended === true,
        attendedAt: reg.attendedAt ?? null,
        registeredAt: reg.registeredAt,
        passCode: getPassCode(reg.id),
        source: "api",
        plusOneCount: sub?.plusOneName ? 1 : 0,
        plusOneName: sub?.plusOneName,
        dietary: sub?.dietary,
        notes: sub?.notes,
        customAnswers: sub?.customAnswers,
      };
    });

    const apiEmails = new Set(apiItems.map((i) => i.email.toLowerCase()));
    const guestItems: UnifiedParticipant[] = localGuests
      .filter((g) => !apiEmails.has(g.email.toLowerCase()))
      .map((g) => ({
        id: g.id,
        fullName: g.fullName,
        email: g.email,
        phone: g.phone,
        category: g.category,
        rsvpStatus: g.rsvpStatus,
        attended: g.attended,
        attendedAt: g.attendedAt,
        registeredAt: g.registeredAt,
        passCode: getPassCode(g.id),
        source: g.source,
        plusOneCount: g.plusOneCount ?? 0,
        dietary: g.dietary,
        notes: g.notes,
        customAnswers: g.customAnswers,
      }));

    return [...apiItems, ...guestItems];
  }, [selectedEventId, apiRegistrations, localGuests, submissions]);

  const confirmedCount = useMemo(
    () =>
      unifiedParticipants.filter((p) => p.rsvpStatus === "CONFIRMED").length,
    [unifiedParticipants]
  );

  const pendingCount = useMemo(
    () =>
      unifiedParticipants.filter(
        (p) => p.rsvpStatus === "INVITED" || p.rsvpStatus === "PENDING"
      ).length,
    [unifiedParticipants]
  );

  const checkedInCount = useMemo(
    () => unifiedParticipants.filter((p) => p.attended).length,
    [unifiedParticipants]
  );

  async function handleAddGuest(guest: {
    fullName: string;
    email: string;
    phone?: string;
    category: GuestCategory;
    rsvpStatus: RsvpStatus;
    plusOneCount?: number;
    dietary?: string;
    notes?: string;
  }) {
    if (!selectedEventId) return;
    try {
      const created = await addEventGuest(selectedEventId, guest);
      setLocalGuests((prev) => [created, ...prev]);
      showToast(`Added ${guest.fullName} to guest list.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add guest.");
    }
  }

  async function handleUpdateRsvp(
    participant: UnifiedParticipant,
    rsvpStatus: RsvpStatus
  ) {
    if (!selectedEventId) return;
    try {
      if (participant.source === "api") {
        await updateRegisteredUserOverride(selectedEventId, participant.email, {
          rsvpStatus,
        });
        setSubmissions(await getEventSubmissions(selectedEventId));
      } else {
        const updated = await updateGuestRecord(selectedEventId, participant.id, {
          rsvpStatus,
        });
        setLocalGuests((prev) =>
          prev.map((g) => (g.id === updated.id ? updated : g))
        );
      }
      showToast(`Updated RSVP for ${participant.fullName} to ${rsvpStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update RSVP.");
    }
  }

  async function handleUpdateCategory(
    participant: UnifiedParticipant,
    category: GuestCategory
  ) {
    if (!selectedEventId) return;
    try {
      if (participant.source === "api") {
        await updateRegisteredUserOverride(selectedEventId, participant.email, {
          category,
        });
        setSubmissions(await getEventSubmissions(selectedEventId));
      } else {
        const updated = await updateGuestRecord(selectedEventId, participant.id, {
          category,
        });
        setLocalGuests((prev) =>
          prev.map((g) => (g.id === updated.id ? updated : g))
        );
      }
      showToast(`Assigned ${participant.fullName} as ${category}.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update category."
      );
    }
  }

  async function handleRemoveGuest(guestId: string) {
    if (!selectedEventId) return;
    try {
      await removeLocalGuest(selectedEventId, guestId);
      setLocalGuests((prev) => prev.filter((g) => g.id !== guestId));
      showToast("Guest removed from list.");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not remove guest."
      );
    }
  }

  async function handleToggleCheckIn(
    participant: UnifiedParticipant,
    attended: boolean
  ) {
    if (!selectedEventId) return;
    setUpdatingCheckInId(participant.id);

    try {
      if (participant.source === "api") {
        const updated = await updateRegistrationAttendance(
          selectedEventId,
          participant.id,
          attended
        );
        setApiRegistrations((prev) =>
          prev.map((reg) =>
            reg.id === participant.id
              ? {
                  ...reg,
                  attended: updated.attended,
                  attendedAt: updated.attendedAt,
                }
              : reg
          )
        );
      } else {
        const updated = await updateGuestRecord(selectedEventId, participant.id, {
          attended,
        });
        setLocalGuests((prev) =>
          prev.map((g) => (g.id === updated.id ? updated : g))
        );
      }
      showToast(
        attended
          ? `${participant.fullName} checked in!`
          : `Check-in undone for ${participant.fullName}.`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not update check-in status."
      );
    } finally {
      setUpdatingCheckInId(null);
    }
  }

  async function handleSaveFormConfig(next: EventRegistrationFormConfig) {
    if (!selectedEventId) return;
    try {
      const saved = await saveEventFormConfig(selectedEventId, next);
      setFormConfig(saved);
      showToast("Custom registration form schema saved!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save form schema."
      );
    }
  }

  async function handleSendInvitations(
    recipients: Array<{ name: string; email: string }>,
    options: {
      category: GuestCategory;
      channel: InvitationChannel;
      subject: string;
      message: string;
      addToGuestList: boolean;
    }
  ) {
    if (!selectedEventId) return;
    try {
      const res = await sendEventInvitations(selectedEventId, recipients, options);
      setInvitations((prev) => [...res.invitations, ...prev]);
      if (options.addToGuestList) {
        setLocalGuests(await getEventGuests(selectedEventId));
      }
      showToast(
        `Dispatched ${recipients.length} invitation${
          recipients.length > 1 ? "s" : ""
        }!`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not send invitations."
      );
    }
  }

  async function handleToggleReminder(ruleId: string) {
    if (!selectedEventId) return;
    try {
      const updated = await toggleReminderRule(selectedEventId, ruleId);
      setReminders((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not toggle reminder."
      );
    }
  }

  async function handleTriggerReminder(ruleId: string) {
    if (!selectedEventId) return;
    try {
      const res = await triggerReminderBlast(selectedEventId, ruleId);
      setReminders((prev) =>
        prev.map((r) => (r.id === res.reminder.id ? res.reminder : r))
      );
      showToast(
        res.sentCount === 0
          ? "No one in this reminder's audience has an Eventra account yet."
          : `Reminder sent to ${res.sentCount} ${res.sentCount === 1 ? "person" : "people"}` +
            (res.emailedCount > 0 ? ` (${res.emailedCount} by email).` : ".")
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not send reminder."
      );
    }
  }

  async function handleAddReminder(rule: {
    title: string;
    timing: ReminderRule["timing"];
    timingLabel: string;
    channel: ReminderRule["channel"];
    audience: ReminderRule["audience"];
    messagePreview: string;
    enabled: boolean;
  }) {
    if (!selectedEventId) return;
    try {
      const created = await addCustomReminder(selectedEventId, rule);
      setReminders((prev) => [created, ...prev]);
      showToast("Reminder rule added!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not add reminder rule."
      );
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

      {/* Header & Event Selector */}
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#702832]">
              Participant &amp; Guest Management
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
              Configure custom registration forms, manage guest lists &amp; RSVPs, dispatch invitations &amp; reminders, and track live check-ins.
            </p>
          </div>

          {events.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label
                htmlFor="pm-event-select"
                className="text-xs font-bold uppercase tracking-wider text-[#78716C]"
              >
                Event:
              </label>
              <select
                id="pm-event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                disabled={loadingEvents}
                className="min-w-[240px] rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#702832] focus:border-[#702832] focus:outline-none"
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Selected Event Metadata Banner */}
        {selectedEvent && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/70 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[#78716C]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#702832]">
                <CalendarDays className="h-4 w-4 text-[#B69252]" />
                {formatEventDate(selectedEvent.startsAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#B69252]" />
                {selectedEvent.venue}
              </span>
              <span>
                Checked In:{" "}
                <strong className="text-emerald-700">
                  {checkedInCount} / {unifiedParticipants.length}
                </strong>
              </span>
            </div>

            <Link
              href={`/events/${selectedEvent.id}`}
              className="font-semibold text-[#702832] hover:text-[#B69252] hover:underline"
            >
              View Public Event Page →
            </Link>
          </div>
        )}

        {/* 4 Pillar Tabs */}
        {selectedEvent && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E8E1D7] pt-4">
            {[
              {
                id: "guests" as ActiveTab,
                label: "Guest List & RSVPs",
                count: unifiedParticipants.length,
                icon: Users,
              },
              {
                id: "attendance" as ActiveTab,
                label: "Attendance & Check-In",
                count: `${checkedInCount}/${unifiedParticipants.length}`,
                icon: UserCheck,
              },
              {
                id: "form" as ActiveTab,
                label: "Custom Registration Form",
                count: formConfig?.fields.length ?? 0,
                icon: ClipboardList,
              },
              {
                id: "invitations" as ActiveTab,
                label: "Invitations & Reminders",
                count: invitations.length,
                icon: Bell,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-[#702832] text-white shadow-xs"
                      : "border border-[#E8E1D7] bg-[#F8F5EE]/60 text-[#292524] hover:border-[#B69252] hover:bg-[#F5D7B9]/30"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-[#702832] border border-[#E8E1D7]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={loadEvents}
            className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Body */}
      {loadingEvents || loadingDetails ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C] shadow-xs">
          Loading participant &amp; guest records...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-12 text-center shadow-xs">
          <Users className="mx-auto h-10 w-10 text-[#B69252]" />
          <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
            No events created yet. Create your first event to get started.
          </h3>
          <p className="mt-1 text-xs text-[#78716C]">
            Once an event exists, you can customize registration forms, manage RSVPs, and track check-ins here.
          </p>
          <Link
            href="/admin/events/create"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Event
          </Link>
        </div>
      ) : selectedEvent && formConfig ? (
        <>
          {activeTab === "guests" && (
            <GuestListRsvpTab
              eventTitle={selectedEvent.title}
              capacity={selectedEvent.capacity}
              participants={unifiedParticipants}
              customFields={formConfig.fields}
              onAddGuest={handleAddGuest}
              onUpdateRsvp={handleUpdateRsvp}
              onUpdateCategory={handleUpdateCategory}
              onRemoveGuest={handleRemoveGuest}
              onNotify={showToast}
            />
          )}

          {activeTab === "attendance" && (
            <AttendanceCheckInTab
              eventTitle={selectedEvent.title}
              participants={unifiedParticipants}
              updatingId={updatingCheckInId}
              onToggleCheckIn={handleToggleCheckIn}
              onNotify={showToast}
            />
          )}

          {activeTab === "form" && (
            <CustomFormBuilderTab
              key={selectedEvent.id}
              eventTitle={selectedEvent.title}
              config={formConfig}
              onSaveConfig={handleSaveFormConfig}
            />
          )}

          {activeTab === "invitations" && (
            <InvitationsRemindersTab
              key={`inv-${selectedEvent.id}`}
              eventTitle={selectedEvent.title}
              eventStartsAt={selectedEvent.startsAt}
              invitations={invitations}
              reminders={reminders}
              confirmedCount={confirmedCount}
              pendingCount={pendingCount}
              onSendInvitations={handleSendInvitations}
              onToggleReminder={handleToggleReminder}
              onTriggerReminder={(ruleId) => handleTriggerReminder(ruleId)}
              onAddReminder={handleAddReminder}
            />
          )}
        </>
      ) : null}
    </div>
  );
}
