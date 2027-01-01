import { apiRequest } from "./api";
import type {
  EventRegistrationFormConfig,
  GuestCategory,
  InvitationChannel,
  InvitationRecord,
  LocalGuestEntry,
  ParticipantSubmission,
  ReminderRule,
  RsvpStatus,
} from "@/types/participant-management";

/** Deterministic pass code derived from a registration or guest record UUID */
export function getPassCode(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 33 + id.charCodeAt(i)) >>> 0;
  }
  const code = hash.toString(16).toUpperCase().padStart(4, "0").slice(0, 4);
  return `EVT-${code}`;
}

export async function getEventFormConfig(
  eventId: string
): Promise<EventRegistrationFormConfig> {
  const body = await apiRequest<{ config: EventRegistrationFormConfig }>(
    `/events/${encodeURIComponent(eventId)}/form-config`
  );
  return body.config;
}

export async function saveEventFormConfig(
  eventId: string,
  config: EventRegistrationFormConfig
): Promise<EventRegistrationFormConfig> {
  const body = await apiRequest<{ config: EventRegistrationFormConfig }>(
    `/events/${encodeURIComponent(eventId)}/form-config`,
    {
      method: "PUT",
      body: JSON.stringify(config),
    }
  );
  return body.config;
}

export async function getEventSubmissions(
  eventId: string
): Promise<
  Array<
    ParticipantSubmission & {
      email: string;
      rsvpStatus?: RsvpStatus;
      category?: GuestCategory;
    }
  >
> {
  const body = await apiRequest<{
    submissions: Array<
      ParticipantSubmission & {
        email: string;
        rsvpStatus?: RsvpStatus;
        category?: GuestCategory;
      }
    >;
  }>(`/events/${encodeURIComponent(eventId)}/submissions`);
  return body.submissions ?? [];
}

export async function saveParticipantSubmission(
  eventId: string,
  submission: Omit<ParticipantSubmission, "submittedAt">
): Promise<ParticipantSubmission> {
  const body = await apiRequest<{ submission: ParticipantSubmission }>(
    `/events/${encodeURIComponent(eventId)}/submissions`,
    {
      method: "POST",
      body: JSON.stringify(submission),
    }
  );
  return body.submission;
}

export async function updateRegisteredUserOverride(
  eventId: string,
  email: string,
  patch: { rsvpStatus?: RsvpStatus; category?: GuestCategory }
): Promise<void> {
  await apiRequest(
    `/events/${encodeURIComponent(eventId)}/submissions/override`,
    {
      method: "PATCH",
      body: JSON.stringify({ email, ...patch }),
    }
  );
}

export async function getEventGuests(
  eventId: string
): Promise<LocalGuestEntry[]> {
  const body = await apiRequest<{ guests: LocalGuestEntry[] }>(
    `/events/${encodeURIComponent(eventId)}/guests`
  );
  return body.guests ?? [];
}

export async function addEventGuest(
  eventId: string,
  input: {
    fullName: string;
    email: string;
    phone?: string;
    category: GuestCategory;
    rsvpStatus: RsvpStatus;
    plusOneCount?: number;
    dietary?: string;
    notes?: string;
    source?: "vip-manual" | "invitation";
  }
): Promise<LocalGuestEntry> {
  const body = await apiRequest<{ guest: LocalGuestEntry }>(
    `/events/${encodeURIComponent(eventId)}/guests`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return body.guest;
}

export async function updateGuestRecord(
  eventId: string,
  guestId: string,
  changes: {
    rsvpStatus?: RsvpStatus;
    category?: GuestCategory;
    attended?: boolean;
  }
): Promise<LocalGuestEntry> {
  const body = await apiRequest<{ guest: LocalGuestEntry }>(
    `/events/${encodeURIComponent(eventId)}/guests/${encodeURIComponent(
      guestId
    )}`,
    {
      method: "PATCH",
      body: JSON.stringify(changes),
    }
  );
  return body.guest;
}

export async function removeLocalGuest(
  eventId: string,
  guestId: string
): Promise<void> {
  await apiRequest(
    `/events/${encodeURIComponent(eventId)}/guests/${encodeURIComponent(
      guestId
    )}`,
    { method: "DELETE" }
  );
}

export async function getEventInvitations(
  eventId: string
): Promise<InvitationRecord[]> {
  const body = await apiRequest<{ invitations: InvitationRecord[] }>(
    `/events/${encodeURIComponent(eventId)}/invitations`
  );
  return body.invitations ?? [];
}

export async function sendEventInvitations(
  eventId: string,
  recipients: Array<{ name: string; email: string }>,
  options: {
    category: GuestCategory;
    channel: InvitationChannel;
    subject: string;
    message: string;
    addToGuestList: boolean;
  }
): Promise<{ invitations: InvitationRecord[]; addedCount: number }> {
  return apiRequest<{ invitations: InvitationRecord[]; addedCount: number }>(
    `/events/${encodeURIComponent(eventId)}/invitations`,
    {
      method: "POST",
      body: JSON.stringify({ recipients, ...options }),
    }
  );
}

export async function getEventReminders(
  eventId: string
): Promise<ReminderRule[]> {
  const body = await apiRequest<{ reminders: ReminderRule[] }>(
    `/events/${encodeURIComponent(eventId)}/reminders`
  );
  return body.reminders ?? [];
}

export async function addCustomReminder(
  eventId: string,
  rule: Omit<ReminderRule, "id" | "eventId" | "lastSentAt" | "sentCount">
): Promise<ReminderRule> {
  const body = await apiRequest<{ reminder: ReminderRule }>(
    `/events/${encodeURIComponent(eventId)}/reminders`,
    {
      method: "POST",
      body: JSON.stringify(rule),
    }
  );
  return body.reminder;
}

export async function toggleReminderRule(
  eventId: string,
  ruleId: string
): Promise<ReminderRule> {
  const body = await apiRequest<{ reminder: ReminderRule }>(
    `/events/${encodeURIComponent(eventId)}/reminders/${encodeURIComponent(
      ruleId
    )}/toggle`,
    { method: "PATCH" }
  );
  return body.reminder;
}

export async function triggerReminderBlast(
  eventId: string,
  ruleId: string
): Promise<{ reminder: ReminderRule; sentCount: number; emailedCount: number }> {
  return apiRequest<{ reminder: ReminderRule; sentCount: number; emailedCount: number }>(
    `/events/${encodeURIComponent(eventId)}/reminders/${encodeURIComponent(
      ruleId
    )}/trigger`,
    { method: "POST" }
  );
}
