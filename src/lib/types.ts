/**
 * SUPER_ADMIN: platform operators (no organization).
 * ADMIN: organization accounts (one is the owner).
 * EMPLOYEE: organization staff who work on assigned tasks.
 * MEMBER: attendees (no organization).
 */
export type UserRole = "MEMBER" | "EMPLOYEE" | "ADMIN" | "SUPER_ADMIN";

/** Roles an organization can give its own staff. */
export type OrganizationRole = Extract<UserRole, "EMPLOYEE" | "ADMIN">;

export type UserStatus = "ACTIVE" | "SUSPENDED";

export type OrganizationVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export type User = {
  id: string;
  organizationId?: string | null;
  organizationName?: string | null;
  organizationVerificationStatus?: OrganizationVerificationStatus | null;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  /** True for the admin who registered (and owns) the organization. */
  isOwner?: boolean;
  /** Private: shown to the user and their organization's admins only. */
  phone?: string | null;
  /** API path of the profile photo (use backendUrl), or null. */
  avatarUrl?: string | null;
  /** Reminder and update emails; security emails are always sent. */
  emailNotifications?: boolean;
  createdAt?: string;
};

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";

export type Event = {
  id: string;
  organizationId?: string | null;
  organizationName?: string | null;
  /** True when the organizing organization is verified by the platform. */
  organizationVerified?: boolean;
  title: string;
  description: string;
  venue: string;
  address: string | null;
  city: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number;
  registeredCount?: number;
  status: EventStatus;
  createdBy?: string | null;
  createdAt?: string;
  category?: string;
  tags?: string[];
  image?: string;
  images?: string[];
  imageUrl?: string | null;
};

// Mirrors EVENT_CATEGORIES in the backend's models/Event.js. Keep both in sync.
export const EVENT_CATEGORIES = [
  "Workshop",
  "Seminar",
  "Cultural",
  "Concert",
  "Sports",
  "Competition",
  "Meetup",
  "Volunteering",
  "Other",
] as const;

// --- Contract: AI event draft (POST /ai/event-draft) ---

export type EventDraftContext = Partial<{
  title: string;
  venue: string;
  address: string;
  city: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  category: string;
}>;

/** Drafts are always written in English. */
export type EventDraftInput = {
  notes: string;
  context?: EventDraftContext;
};

export type EventDraft = {
  title: string;
  description: string;
  category: string | null;
  tags: string[];
  /** Filled only when the notes or form state them; otherwise null. */
  venue: string | null;
  address: string | null;
  city: string | null;
  /** Nepal local time, "YYYY-MM-DDTHH:mm" (the datetime-local format). */
  startsAt: string | null;
  endsAt: string | null;
  missingInfo: string[];
};

export type RegistrationRecord = {
  id: string;
  eventId: string;
  userId: string;
  createdAt: string;
};

export type Registration = {
  id: string;
  registeredAt: string;
  attended?: boolean;
  attendedAt?: string | null;
  event: Pick<
    Event,
    "id" | "title" | "venue" | "startsAt" | "endsAt" | "status"
  >;
};

// --- Contract: Agenda ---

export type AgendaItemType = "SESSION" | "ACTIVITY" | "BREAK";

export const AGENDA_TYPES: AgendaItemType[] = ["SESSION", "ACTIVITY", "BREAK"];

export const AGENDA_TYPE_LABELS: Record<AgendaItemType, string> = {
  SESSION: "Session",
  ACTIVITY: "Activity",
  BREAK: "Break",
};

export type AgendaItem = {
  id: string;
  eventId: string;
  title: string;
  description: string;
  itemType: AgendaItemType;
  speakerName: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
};

export type AgendaInput = {
  title: string;
  description?: string;
  itemType?: AgendaItemType;
  speakerName?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt: string;
};

// --- Contract: Budget ---

export type ExpenseCategory =
  | "VENUE"
  | "CATERING"
  | "MARKETING"
  | "EQUIPMENT"
  | "TRANSPORT"
  | "STAFF"
  | "PRINTING"
  | "OTHER";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "VENUE",
  "CATERING",
  "MARKETING",
  "EQUIPMENT",
  "TRANSPORT",
  "STAFF",
  "PRINTING",
  "OTHER",
];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  VENUE: "Venue",
  CATERING: "Catering",
  MARKETING: "Marketing",
  EQUIPMENT: "Equipment",
  TRANSPORT: "Transport",
  STAFF: "Staff",
  PRINTING: "Printing",
  OTHER: "Other",
};

export type ExpenseStatus = "PLANNED" | "PAID" | "VOID";

export const EXPENSE_STATUSES: ExpenseStatus[] = ["PLANNED", "PAID", "VOID"];

export const EXPENSE_STATUS_LABELS: Record<ExpenseStatus, string> = {
  PLANNED: "Planned",
  PAID: "Paid",
  VOID: "Void",
};

export type Expense = {
  id: string;
  eventId: string;
  category: ExpenseCategory;
  description: string;
  vendor: string | null;
  amount: number;
  expenseDate: string;
  status: ExpenseStatus;
  createdAt: string;
};

export type ExpenseInput = {
  category: ExpenseCategory;
  description: string;
  vendor?: string | null;
  amount: number;
  expenseDate?: string;
  status?: ExpenseStatus;
};

export type Budget = {
  eventId: string;
  totalBudget: number;
  currency: string;
  updatedAt: string | null;
};

export type BudgetSummary = {
  currency: string;
  totalBudget: number;
  totalPaid: number;
  totalPlanned: number;
  remaining: number;
  percentUsed: number;
  overBudget: boolean;
  byCategory: {
    category: ExpenseCategory;
    paid: number;
    planned: number;
  }[];
};

// --- Contract: Task ---

export type TaskStatus = "BACKLOG" | "IN_PROGRESS" | "UNDER_REVIEW" | "COMPLETED";

export const TASK_STATUSES: TaskStatus[] = [
  "BACKLOG",
  "IN_PROGRESS",
  "UNDER_REVIEW",
  "COMPLETED",
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  IN_PROGRESS: "In Progress",
  UNDER_REVIEW: "Under Review",
  COMPLETED: "Completed",
};

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export const TASK_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export type Task = {
  id: string;
  eventId: string;
  eventTitle?: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  createdBy?: string | null;
  /** Name of the admin who created the task (on the assignee's board). */
  creatorName?: string | null;
  eventStartsAt?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** Feedback from the latest review (set when changes were requested). */
  reviewNote?: string | null;
  reviewedAt?: string | null;
};

/** An admin's decision on a task submitted for review. */
export type TaskReviewDecision = "APPROVE" | "REQUEST_CHANGES";

/** Name used by the admin dashboard task tracking; same shape as Task. */
export type EventTask = Task;

export type TaskInput = {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string | null;
  dueDate?: string | null;
};

export type TaskProgress = {
  total: number;
  byStatus: Record<TaskStatus, number>;
  completed: number;
  percentComplete: number;
  overdue: number;
};

// --- Contract: Workload ---

export type WorkloadRow = {
  userId: string;
  fullName: string;
  open: number;
  overdue: number;
  completed: number;
};

/** Name used by the admin dashboard; same shape as WorkloadRow. */
export type TeamWorkloadItem = WorkloadRow;

// --- Contract: Schedule Conflict ---

export type ScheduleConflict = {
  /** null when the clashing event belongs to another organization (its details stay private). */
  id: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
};

// --- Contract: Planning Summary ---

export type PlanningSummary = {
  agendaCount: number;
  budget: BudgetSummary;
  tasks: TaskProgress;
};
