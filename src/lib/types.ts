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

export type AgendaItem = {
  id: string;
  eventId: string;
  title: string;
  description?: string;
  itemType: "SESSION" | "ACTIVITY" | "BREAK";
  speakerName?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt: string;
  position: number;
  createdAt: string;
};

// --- Contract: Budget ---

export type Budget = {
  eventId: string;
  totalBudget: number;
  currency: string;
  updatedAt: string;
};

export type Expense = {
  id: string;
  eventId: string;
  category:
    | "VENUE"
    | "CATERING"
    | "MARKETING"
    | "EQUIPMENT"
    | "TRANSPORT"
    | "STAFF"
    | "PRINTING"
    | "OTHER";
  description: string;
  vendor?: string | null;
  amount: number;
  expenseDate: string; // YYYY-MM-DD
  status: "PLANNED" | "PAID";
  createdAt: string;
};

export type BudgetSummary = {
  totalBudget: number;
  totalPaid: number;
  totalPlanned: number;
  remaining: number; // totalBudget - totalPaid
  percentUsed: number; // 0-100+ (paid/budget)
  overBudget: boolean;
  byCategory: {
    category: string;
    paid: number;
    planned: number;
  }[];
};

// --- Contract: Task ---

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export type TaskStatus = "BACKLOG" | "IN_PROGRESS" | "UNDER_REVIEW" | "COMPLETED";

export type Task = {
  id: string;
  eventId?: string; // optional for cross-event
  eventTitle?: string | null; // only on cross-event lists
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo?: string | null;
  assigneeName?: string | null;
  dueDate?: string | null; // YYYY-MM-DD or ISO
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
};

export type TaskProgress = {
  total: number;
  byStatus: {
    BACKLOG: number;
    IN_PROGRESS: number;
    UNDER_REVIEW: number;
    COMPLETED: number;
  };
  completed: number;
  percentComplete: number; // 0-100 integer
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