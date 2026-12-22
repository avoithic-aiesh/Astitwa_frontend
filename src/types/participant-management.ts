export type FormFieldType =
  | "text"
  | "email"
  | "tel"
  | "number"
  | "select"
  | "textarea"
  | "checkbox";

export interface CustomFormField {
  id: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
  helperText?: string;
}

export interface EventRegistrationFormConfig {
  eventId: string;
  enabled: boolean;
  requireConfirmation: boolean;
  collectDietary: boolean;
  allowPlusOne: boolean;
  confirmationMessage: string;
  fields: CustomFormField[];
  updatedAt: string;
}

export type RsvpStatus =
  | "CONFIRMED"
  | "INVITED"
  | "PENDING"
  | "DECLINED"
  | "WAITLISTED";

export type GuestCategory =
  | "Participant"
  | "VIP Guest"
  | "Speaker"
  | "Volunteer"
  | "Media";

export interface ParticipantSubmission {
  phone?: string;
  notes?: string;
  dietary?: string;
  plusOneCount?: number;
  plusOneName?: string;
  customAnswers: Record<string, string | boolean>;
  submittedAt: string;
}

export interface LocalGuestEntry {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  phone?: string;
  category: GuestCategory;
  rsvpStatus: RsvpStatus;
  plusOneCount?: number;
  notes?: string;
  dietary?: string;
  attended: boolean;
  attendedAt: string | null;
  registeredAt: string;
  source: "vip-manual" | "invitation";
  customAnswers?: Record<string, string | boolean>;
}

export interface UnifiedParticipant {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  category: GuestCategory;
  rsvpStatus: RsvpStatus;
  attended: boolean;
  attendedAt: string | null;
  registeredAt: string;
  passCode: string;
  source: "api" | "vip-manual" | "invitation";
  plusOneCount?: number;
  plusOneName?: string;
  dietary?: string;
  notes?: string;
  customAnswers?: Record<string, string | boolean>;
}

export type InvitationChannel = "Email" | "Email + In-App";
export type InvitationDeliveryStatus =
  | "Sent"
  | "Opened"
  | "RSVP Confirmed"
  | "Declined";

export interface InvitationRecord {
  id: string;
  eventId: string;
  recipientName: string;
  recipientEmail: string;
  category: GuestCategory;
  channel: InvitationChannel;
  subject: string;
  message: string;
  status: InvitationDeliveryStatus;
  sentAt: string;
  rsvpCode: string;
}

export type ReminderTiming =
  | "72h_before"
  | "24h_before"
  | "2h_before"
  | "custom";

export type ReminderChannel = "Email" | "In-App" | "Email + In-App";
export type ReminderAudience =
  | "All Confirmed"
  | "Pending RSVPs"
  | "VIP Guests";

export interface ReminderRule {
  id: string;
  eventId: string;
  title: string;
  timing: ReminderTiming;
  timingLabel: string;
  channel: ReminderChannel;
  audience: ReminderAudience;
  messagePreview: string;
  enabled: boolean;
  lastSentAt: string | null;
  sentCount: number;
}
