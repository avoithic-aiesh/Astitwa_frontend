import type {
  DateRange,
  MetricCardData,
  ConnectedSocialAccount,
  SocialPublishingStats,
  CalendarPostItem,
  ChartDataPoint,
  PendingActionItem,
  TeamTaskItem,
  RecentActivityItem,
} from "@/types/dashboard-admin";

export const mockOrganization = {
  name: "Kathmandu Valley Cultural Society",
  shortName: "KVCS",
  verified: true,
  role: "Organization Administrator",
  currentAdmin: {
    name: "Aieshma Rajbhandari",
    email: "aieshma@kvcs.org.np",
    avatar: "AR",
  },
};

export function getMetricsByDateRange(range: DateRange): MetricCardData[] {
  switch (range) {
    case "7d":
      return [
        {
          id: "events",
          title: "Total Events",
          value: 14,
          change: "+3 this week",
          isPositive: true,
          subInfo: "4 Upcoming · 10 Completed",
          secondaryInfo: "Next: Indra Jatra Gala",
          badge: "Active",
          href: "/admin/events",
          iconName: "events",
        },
        {
          id: "registrations",
          title: "Total Registrations",
          value: "640",
          change: "+14.2% vs last week",
          isPositive: true,
          subInfo: "92% avg capacity filled",
          secondaryInfo: "128 tickets remaining",
          badge: "Trending",
          href: "/admin/events/registrations",
          iconName: "registrations",
        },
        {
          id: "posts",
          title: "Published Posts",
          value: "38",
          change: "+8 posts this week",
          isPositive: true,
          subInfo: "12 Scheduled · 5 Drafts",
          secondaryInfo: "3 Pending approvals",
          badge: "Social",
          href: "/admin/post-scheduling",
          iconName: "posts",
        },
        {
          id: "team",
          title: "Active Team Members",
          value: "16",
          change: "100% active",
          isPositive: true,
          subInfo: "8 Tasks completed this week",
          secondaryInfo: "4 Tasks in progress",
          badge: "Team",
          href: "/admin/user-management",
          iconName: "team",
        },
      ];
    case "90d":
      return [
        {
          id: "events",
          title: "Total Events",
          value: 48,
          change: "+28% vs previous quarter",
          isPositive: true,
          subInfo: "8 Upcoming · 40 Completed",
          secondaryInfo: "Avg 310 attendees per event",
          badge: "Quarterly",
          href: "/admin/events",
          iconName: "events",
        },
        {
          id: "registrations",
          title: "Total Registrations",
          value: "4,820",
          change: "+32.5% quarterly growth",
          isPositive: true,
          subInfo: "88% avg venue capacity",
          secondaryInfo: "4.8/5 avg attendee rating",
          badge: "High Growth",
          href: "/admin/events/registrations",
          iconName: "registrations",
        },
        {
          id: "posts",
          title: "Published Posts",
          value: "412",
          change: "+48 posts vs target",
          isPositive: true,
          subInfo: "18 Scheduled · 9 Drafts",
          secondaryInfo: "124k total engagement",
          badge: "Organic",
          href: "/admin/post-scheduling",
          iconName: "posts",
        },
        {
          id: "team",
          title: "Active Team Members",
          value: "22",
          change: "+4 new coordinators",
          isPositive: true,
          subInfo: "112 Tasks completed to date",
          secondaryInfo: "98% on-time completion",
          badge: "Staffed",
          href: "/admin/user-management",
          iconName: "team",
        },
      ];
    case "30d":
    default:
      return [
        {
          id: "events",
          title: "Total Events",
          value: 24,
          change: "+12% this month",
          isPositive: true,
          subInfo: "6 Upcoming · 18 Completed",
          secondaryInfo: "2 Flagship festivals slated",
          badge: "Live Cycle",
          href: "/admin/events",
          iconName: "events",
        },
        {
          id: "registrations",
          title: "Total Registrations",
          value: "1,480",
          change: "+18.4% vs last month",
          isPositive: true,
          subInfo: "89% average capacity filled",
          secondaryInfo: "Top: Indra Jatra Walk (380)",
          badge: "High Demand",
          href: "/admin/events/registrations",
          iconName: "registrations",
        },
        {
          id: "posts",
          title: "Published Posts",
          value: "142",
          change: "+22% engagement rate",
          isPositive: true,
          subInfo: "18 Scheduled · 4 Drafts",
          secondaryInfo: "3 Posts pending approval",
          badge: "Active",
          href: "/admin/post-scheduling",
          iconName: "posts",
        },
        {
          id: "team",
          title: "Active Team Members",
          value: "16",
          change: "9 Assigned tasks active",
          isPositive: true,
          subInfo: "3 Tasks awaiting review",
          secondaryInfo: "1 Overdue reminder",
          badge: "Coordinated",
          href: "/admin/user-management",
          iconName: "team",
        },
      ];
  }
}

export const mockSocialAccounts: ConnectedSocialAccount[] = [
  {
    platform: "facebook",
    accountName: "Eventra Nepal Cultural Network",
    handle: "@eventra.nepal",
    followers: "14.8k followers",
    connected: true,
    lastSynced: "12 mins ago",
  },
  {
    platform: "instagram",
    accountName: "Astitwa & Eventra Heritage",
    handle: "@eventra.heritage",
    followers: "28.4k followers",
    connected: true,
    lastSynced: "Just now",
  },
];

export const mockSocialStats: SocialPublishingStats = {
  published: 142,
  scheduled: 18,
  drafts: 4,
  pendingApproval: 3,
  failed: 1,
};

export const mockCalendarPosts: CalendarPostItem[] = [
  {
    id: "post-1",
    title: "Sneak Peek: Lakhey Mask Master Craftsman Feature",
    date: "Today, Nov 27",
    time: "06:30 PM",
    platform: "instagram",
    status: "Scheduled",
    campaign: "Indra Jatra 2026",
  },
  {
    id: "post-2",
    title: "Early Bird Tickets: Heritage Architecture Walk",
    date: "Tomorrow, Nov 28",
    time: "09:00 AM",
    platform: "both",
    status: "Pending Approval",
    campaign: "Walk Ward 16",
  },
  {
    id: "post-3",
    title: "Dhime Drumming Rhythms: 101 Guide for Beginners",
    date: "Sat, Nov 29",
    time: "04:00 PM",
    platform: "facebook",
    status: "Draft",
    campaign: "Newari Workshop",
  },
  {
    id: "post-4",
    title: "Recap Highlights: Basantapur Conservation Circle",
    date: "Sun, Nov 30",
    time: "11:30 AM",
    platform: "instagram",
    status: "Scheduled",
    campaign: "Conservation",
  },
  {
    id: "post-5",
    title: "Youth Volunteers Callout for Winter Jatra Setup",
    date: "Mon, Dec 01",
    time: "08:00 AM",
    platform: "both",
    status: "Failed",
    campaign: "Volunteer Drive",
  },
];

export function getAnalyticsData(range: DateRange): ChartDataPoint[] {
  switch (range) {
    case "7d":
      return [
        { label: "Mon", date: "Nov 21", registrations: 45, attendance: 40, reach: 2400, engagement: 420 },
        { label: "Tue", date: "Nov 22", registrations: 72, attendance: 65, reach: 3800, engagement: 610 },
        { label: "Wed", date: "Nov 23", registrations: 95, attendance: 88, reach: 4900, engagement: 830 },
        { label: "Thu", date: "Nov 24", registrations: 110, attendance: 102, reach: 5600, engagement: 950 },
        { label: "Fri", date: "Nov 25", registrations: 140, attendance: 128, reach: 7200, engagement: 1280 },
        { label: "Sat", date: "Nov 26", registrations: 185, attendance: 172, reach: 9800, engagement: 1740 },
        { label: "Sun", date: "Nov 27", registrations: 155, attendance: 148, reach: 8900, engagement: 1510 },
      ];
    case "90d":
      return [
        { label: "W1", date: "Sep W1", registrations: 240, attendance: 210, reach: 18000, engagement: 2900 },
        { label: "W3", date: "Sep W3", registrations: 310, attendance: 280, reach: 24000, engagement: 3800 },
        { label: "W5", date: "Oct W1", registrations: 480, attendance: 420, reach: 36000, engagement: 5600 },
        { label: "W7", date: "Oct W3", registrations: 620, attendance: 580, reach: 49000, engagement: 7900 },
        { label: "W9", date: "Nov W1", registrations: 790, attendance: 710, reach: 62000, engagement: 9800 },
        { label: "W11", date: "Nov W3", registrations: 920, attendance: 850, reach: 78000, engagement: 12400 },
        { label: "W12", date: "Nov W4", registrations: 1120, attendance: 1040, reach: 94000, engagement: 15200 },
      ];
    case "30d":
    default:
      return [
        { label: "Nov 01", date: "Nov 01", registrations: 55, attendance: 48, reach: 3200, engagement: 520 },
        { label: "Nov 05", date: "Nov 05", registrations: 90, attendance: 78, reach: 4800, engagement: 780 },
        { label: "Nov 10", date: "Nov 10", registrations: 135, attendance: 120, reach: 6400, engagement: 1020 },
        { label: "Nov 15", date: "Nov 15", registrations: 210, attendance: 195, reach: 11200, engagement: 1850 },
        { label: "Nov 20", date: "Nov 20", registrations: 175, attendance: 160, reach: 9400, engagement: 1490 },
        { label: "Nov 25", date: "Nov 25", registrations: 260, attendance: 242, reach: 14800, engagement: 2360 },
        { label: "Nov 27", date: "Nov 27", registrations: 310, attendance: 288, reach: 18200, engagement: 2910 },
      ];
  }
}

export const mockPendingActions: PendingActionItem[] = [
  {
    id: "act-1",
    title: "3 Social Posts Awaiting Admin Approval",
    description: "Festival teaser reel and 2 Instagram carousel drafts require review before scheduled publish.",
    type: "approval",
    severity: "high",
    dueText: "Due by 05:00 PM today",
    actionText: "Review Posts (3)",
    actionHref: "/admin/content-approval",
  },
  {
    id: "act-2",
    title: "Overdue Task: Finalize Indra Jatra Venue Sound Permit",
    description: "Assigned to Aarav M. Ward 16 community clearance requires signature.",
    type: "overdue",
    severity: "high",
    dueText: "1 day overdue",
    actionText: "Resolve Task",
    actionHref: "/admin/task-management",
  },
  {
    id: "act-3",
    title: "Upcoming Event: Indra Jatra Gala in 8 Days",
    description: "Capacity is at 84% (380/450). Prepare volunteer badges and attendee registration desk check-in lists.",
    type: "reminder",
    severity: "medium",
    dueText: "Starts Dec 05, 2026",
    actionText: "View Event Dashboard",
    actionHref: "/admin/events",
  },
  {
    id: "act-4",
    title: "Scheduled Instagram Post Failed to Publish",
    description: "Volunteer drive announcement failed due to Meta access token refresh timeout.",
    type: "failed",
    severity: "medium",
    dueText: "Failed 2 hrs ago",
    actionText: "Retry Post",
    actionHref: "/admin/post-scheduling",
  },
];

export const mockTeamTasks: TeamTaskItem[] = [
  {
    id: "task-1",
    title: "Design final promotional banner for Indra Jatra Gala",
    assignee: { name: "Sneha Bajracharya", role: "Creative Lead" },
    dueDate: "Today, Nov 27",
    status: "Review",
    priority: "High",
  },
  {
    id: "task-2",
    title: "Coordinate traditional musicians for Dhime workshop",
    assignee: { name: "Prashant Joshi", role: "Event Logistics" },
    dueDate: "Nov 29, 2026",
    status: "Pending",
    priority: "High",
  },
  {
    id: "task-3",
    title: "Publish Instagram reel on Newari Woodcarving heritage",
    assignee: { name: "Aman Shrestha", role: "Social Specialist" },
    dueDate: "Nov 28, 2026",
    status: "Pending",
    priority: "Medium",
  },
  {
    id: "task-4",
    title: "Prepare safety & sanitation guidelines for Basantapur walk",
    assignee: { name: "Pooja Shakya", role: "Operations" },
    dueDate: "Dec 01, 2026",
    status: "Completed",
    priority: "Medium",
  },
  {
    id: "task-5",
    title: "Verify attendee RSVP list with emergency contact details",
    assignee: { name: "Aieshma Rajbhandari", role: "Admin" },
    dueDate: "Nov 30, 2026",
    status: "Pending",
    priority: "Low",
  },
];

export const mockRecentActivities: RecentActivityItem[] = [
  {
    id: "actv-1",
    user: { name: "Bikash Shrestha" },
    action: "registered for",
    target: "Indra Jatra Cultural Gala & Mask Dance",
    timestamp: "2 mins ago",
    type: "registration",
    statusColor: "emerald",
  },
  {
    id: "actv-2",
    user: { name: "Sneha Bajracharya" },
    action: "submitted for approval",
    target: "Instagram Reel: 'Behind The Living Goddess Heritage'",
    timestamp: "18 mins ago",
    type: "approval",
    statusColor: "amber",
  },
  {
    id: "actv-3",
    user: { name: "Aman Shrestha" },
    action: "successfully published",
    target: "Heritage Walk Photo Story to Facebook Page",
    timestamp: "2 hours ago",
    type: "social",
    statusColor: "blue",
  },
  {
    id: "actv-4",
    user: { name: "Prashant Joshi" },
    action: "completed task",
    target: "Patan Museum Courtyard acoustic permit verified",
    timestamp: "4 hours ago",
    type: "task",
    statusColor: "emerald",
  },
  {
    id: "actv-5",
    user: { name: "System Scheduler" },
    action: "reported failure on",
    target: "Post Scheduling: Volunteer Drive Reel (Token timeout)",
    timestamp: "5 hours ago",
    type: "social",
    statusColor: "rose",
  },
  {
    id: "actv-6",
    user: { name: "Aieshma Rajbhandari" },
    action: "created new event",
    target: "Traditional Newari Dhime & Flute Workshop",
    timestamp: "Yesterday",
    type: "event",
    statusColor: "stone",
  },
];

export const mockNotifications = [
  {
    id: "notif-1",
    title: "New Registration Milestone",
    message: "Indra Jatra Gala has crossed 380 registrations (84% capacity).",
    time: "10m ago",
    read: false,
    link: "/admin/events",
  },
  {
    id: "notif-2",
    title: "Post Awaiting Approval",
    message: "Sneha submitted 'Lakhey Mask Master Craftsman' for review.",
    time: "25m ago",
    read: false,
    link: "/admin/content-approval",
  },
  {
    id: "notif-3",
    title: "Task Overdue Notice",
    message: "Sound permit for Ward 16 walk is pending approval.",
    time: "2h ago",
    read: false,
    link: "/admin/task-management",
  },
  {
    id: "notif-4",
    title: "Scheduled Post Published",
    message: "Your Facebook post on Patan Durbar was successfully shared.",
    time: "4h ago",
    read: true,
    link: "/admin/post-scheduling",
  },
  {
    id: "notif-5",
    title: "System Synchronization",
    message: "Meta Graph API token refreshed for @eventra.heritage.",
    time: "1d ago",
    read: true,
    link: "/admin/settings",
  },
];
