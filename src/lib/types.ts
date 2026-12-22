export type UserRole = "MEMBER" | "ADMIN" | "SUPER_ADMIN";

export type UserStatus = "ACTIVE" | "SUSPENDED";

export type User = {
  id: string;
  organizationId?: string | null;
  organizationName?: string | null;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
};

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";

export type Event = {
  id: string;
  organizationId?: string | null;
  organizationName?: string | null;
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
  attended?: boolean;
  attendedAt?: string | null;
  event: Pick<
    Event,
    "id" | "title" | "venue" | "startsAt" | "endsAt" | "status"
  >;
};

export type TaskStatus =
  | "BACKLOG"
  | "IN_PROGRESS"
  | "UNDER_REVIEW"
  | "COMPLETED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export type EventTask = {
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
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type TeamWorkloadItem = {
  userId: string;
  fullName: string;
  open: number;
  overdue: number;
  completed: number;
};
