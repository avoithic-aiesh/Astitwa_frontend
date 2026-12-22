export type DateRange = "7d" | "30d" | "90d";

export interface MetricCardData {
  id: string;
  title: string;
  value: string | number;
  change: string;
  isPositive: boolean;
  subInfo: string;
  secondaryInfo?: string;
  badge?: string;
  href: string;
  iconName: "events" | "registrations" | "posts" | "team";
}

export interface SocialPublishingStats {
  published: number;
  scheduled: number;
  drafts: number;
  pendingApproval: number;
  failed: number;
}
