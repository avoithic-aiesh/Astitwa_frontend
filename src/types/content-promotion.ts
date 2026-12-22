export type SocialPlatform = "instagram" | "facebook";

export type PostFormat =
  | "Post"
  | "Reel / Video"
  | "Story"
  | "Poster Carousel";

export type SocialPostStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "SCHEDULED"
  | "PUBLISHED"
  | "FAILED";

export type MediaAssetType = "photo" | "video" | "poster";

export interface MediaAsset {
  id: string;
  eventId: string;
  eventTitle: string;
  title: string;
  type: MediaAssetType;
  url: string;
  sizeLabel?: string;
  dimensions?: string;
  duration?: string;
  tags: string[];
  featuredPoster?: boolean;
  uploadedAt: string;
}

export interface PromoCopyRecord {
  eventId: string;
  headline: string;
  shortTeaser: string;
  fullDescription: string;
  instagramCaption: string;
  facebookPost: string;
  callToAction: string;
  hashtags: string[];
  updatedAt: string;
}

export interface PostEngagement {
  reach: number;
  impressions?: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
}

export interface SocialPost {
  id: string;
  eventId?: string;
  eventTitle?: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: SocialPlatform[];
  format: PostFormat;
  mediaAssetId?: string;
  mediaUrl?: string;
  mediaType?: MediaAssetType;
  scheduledAt?: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  status: SocialPostStatus;
  author: string;
  authorId?: string | null;
  createdAt: string;
  publishedAt?: string;
  externalPostIds?: Record<string, string>;
  errorReason?: string;
  metricsSynced?: boolean;
  metricsSyncedAt?: string | null;
  engagement: PostEngagement;
}

export type SocialAccountStatus =
  | "CONNECTED"
  | "DISCONNECTED"
  | "TOKEN_EXPIRED"
  | "MISSING_PERMISSIONS";

export interface SocialChannelAccount {
  id: string | null;
  platform: SocialPlatform;
  externalAccountId: string | null;
  accountName: string | null;
  username: string | null;
  permissions: string[];
  status: SocialAccountStatus;
  connected: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  updatedAt: string | null;
}

export interface EventAnalyticsRow {
  eventId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  status: string;
  registrationsCount: number;
  registeredUsersCount: number;
  manualGuestsCount: number;
  checkedInCount: number;
  vipCount: number;
}

export interface OrganizationAnalyticsResponse {
  accounts: SocialChannelAccount[];
  posts: SocialPost[];
  eventAnalytics: EventAnalyticsRow[];
  socialMetricsAvailable: boolean;
  socialMetricsReason: string | null;
  socialTotals: PostEngagement | null;
}

export interface ContentIdeaItem {
  id: string;
  eventId: string | null;
  eventTitle: string | null;
  title: string;
  notes: string;
  status: "IDEA" | "IN_REVIEW" | "APPROVED";
  authorName: string;
  createdAt: string;
}

export interface OrganizationSettings {
  organizationId: string;
  name: string;
  slug: string;
  timezone: string;
  contactEmail: string;
  createdAt: string;
  updatedAt: string | null;
}
