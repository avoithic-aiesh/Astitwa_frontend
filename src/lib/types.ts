export type UserRole = "MEMBER" | "ADMIN" | "SUPER_ADMIN";

export type UserStatus = "ACTIVE" | "SUSPENDED";

export type User = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
};

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";

export type Event = {
  id: string;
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
  eventTitle?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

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

// --- Contract: Schedule Conflict ---

export type ScheduleConflict = {
  id: string;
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
