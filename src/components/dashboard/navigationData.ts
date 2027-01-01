import {
  DashboardIcon,
  EventManagementIcon,
  CalendarIcon,
  PostSchedulingIcon,
  ContentApprovalIcon,
  TaskManagementIcon,
  AnalyticsIcon,
  ContentOrganizationIcon,
  UserManagementIcon,
  NotificationsIcon,
  ParticipantsIcon,
  SubmenuBulletIcon,
} from "./icons/SidebarIcons";
import { ShieldCheck } from "lucide-react";
import type { NavItem } from "@/types/navigation";

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    href: "/admin",
    icon: DashboardIcon,
  },
  {
    id: "event-management",
    title: "Event Management",
    href: "/admin/events",
    icon: EventManagementIcon,
    isExpandable: true,
    children: [
      {
        id: "all-events",
        title: "All Events",
        href: "/admin/events",
        icon: SubmenuBulletIcon,
      },
      {
        id: "create-event",
        title: "Create Event",
        href: "/admin/events/create",
        icon: SubmenuBulletIcon,
      },
      {
        id: "event-registrations",
        title: "Registrations & Check-In",
        href: "/admin/events/registrations",
        icon: SubmenuBulletIcon,
      },
    ],
  },
  {
    id: "participants",
    title: "Participants & Guests",
    href: "/admin/participants",
    icon: ParticipantsIcon,
  },
  {
    id: "content-calendar",
    title: "Content Calendar",
    href: "/admin/content-calendar",
    icon: CalendarIcon,
  },
  {
    id: "post-scheduling",
    title: "Post Scheduling",
    href: "/admin/post-scheduling",
    icon: PostSchedulingIcon,
  },
  {
    id: "content-approval",
    title: "Content Approval",
    href: "/admin/content-approval",
    icon: ContentApprovalIcon,
  },
  {
    id: "task-management",
    title: "Task Management",
    href: "/admin/task-management",
    icon: TaskManagementIcon,
  },
  {
    id: "analytics",
    title: "Analytics",
    href: "/admin/analytics",
    icon: AnalyticsIcon,
  },
  {
    id: "content-organization",
    title: "Content Organization",
    href: "/admin/content-organization",
    icon: ContentOrganizationIcon,
  },
  {
    id: "user-management",
    title: "User Management",
    href: "/admin/user-management",
    icon: UserManagementIcon,
  },
  {
    id: "verification",
    title: "Verification",
    href: "/admin/verification",
    icon: ShieldCheck,
  },
  {
    id: "notifications",
    title: "Notifications",
    href: "/admin/notifications",
    icon: NotificationsIcon,
  },
];
