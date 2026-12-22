import { apiRequest } from "./api";
import type {
  ContentIdeaItem,
  MediaAsset,
  MediaAssetType,
  OrganizationAnalyticsResponse,
  OrganizationSettings,
  PostFormat,
  PromoCopyRecord,
  SocialChannelAccount,
  SocialPlatform,
  SocialPost,
  SocialPostStatus,
} from "@/types/content-promotion";

export async function getSocialAccounts(): Promise<SocialChannelAccount[]> {
  const body = await apiRequest<{ accounts: SocialChannelAccount[] }>(
    "/social/accounts"
  );
  return body.accounts ?? [];
}

export async function connectSocialAccount(input: {
  platform: SocialPlatform;
  externalAccountId: string;
  accessToken: string;
}): Promise<SocialChannelAccount> {
  const body = await apiRequest<{ account: SocialChannelAccount }>(
    "/social/accounts/connect",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return body.account;
}

export async function disconnectSocialAccount(
  platform: SocialPlatform
): Promise<SocialChannelAccount[]> {
  const body = await apiRequest<{ accounts: SocialChannelAccount[] }>(
    `/social/accounts/${encodeURIComponent(platform)}`,
    { method: "DELETE" }
  );
  return body.accounts ?? [];
}

export async function syncSocialMetrics(): Promise<{
  syncedPosts: number;
  errors: string[];
  accounts: SocialChannelAccount[];
  posts: SocialPost[];
}> {
  return apiRequest("/social/sync", { method: "POST" });
}

export async function getOrganizationAnalytics(): Promise<OrganizationAnalyticsResponse> {
  return apiRequest<OrganizationAnalyticsResponse>("/social/analytics");
}

export async function getSocialPosts(): Promise<SocialPost[]> {
  const body = await apiRequest<{ posts: SocialPost[] }>("/social/posts");
  return body.posts ?? [];
}

export async function createSocialPost(input: {
  eventId?: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: SocialPlatform[];
  format: PostFormat;
  mediaAssetId?: string;
  mediaUrl?: string;
  mediaType?: MediaAssetType;
  scheduledDate: string;
  scheduledTime: string;
  status: "DRAFT" | "PENDING_APPROVAL" | "SCHEDULED";
}): Promise<SocialPost> {
  const body = await apiRequest<{ post: SocialPost }>("/social/posts", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return body.post;
}

export async function updateSocialPostStatus(
  id: string,
  status: "DRAFT" | "PENDING_APPROVAL" | "SCHEDULED"
): Promise<SocialPost> {
  const body = await apiRequest<{ post: SocialPost }>(
    `/social/posts/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
  return body.post;
}

export async function rescheduleSocialPost(
  id: string,
  scheduledDate: string,
  scheduledTime: string
): Promise<SocialPost> {
  const body = await apiRequest<{ post: SocialPost }>(
    `/social/posts/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ scheduledDate, scheduledTime }),
    }
  );
  return body.post;
}

export async function publishSocialPostNow(id: string): Promise<SocialPost> {
  const body = await apiRequest<{ post: SocialPost }>(
    `/social/posts/${encodeURIComponent(id)}/publish`,
    { method: "POST" }
  );
  return body.post;
}

export async function deleteSocialPost(id: string): Promise<void> {
  await apiRequest(`/social/posts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getMediaAssets(): Promise<MediaAsset[]> {
  const body = await apiRequest<{ assets: MediaAsset[] }>("/content/media");
  return body.assets ?? [];
}

export async function addMediaAsset(input: {
  eventId?: string;
  title: string;
  type: MediaAssetType;
  url: string;
  sizeLabel?: string;
  dimensions?: string;
  duration?: string;
  tags: string[];
  featuredPoster?: boolean;
}): Promise<MediaAsset> {
  const body = await apiRequest<{ asset: MediaAsset }>("/content/media", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return body.asset;
}

export async function deleteMediaAsset(id: string): Promise<void> {
  await apiRequest(`/content/media/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function setFeaturedPoster(
  assetId: string,
  eventId: string
): Promise<MediaAsset[]> {
  const body = await apiRequest<{ assets: MediaAsset[] }>(
    `/content/media/${encodeURIComponent(assetId)}/featured`,
    {
      method: "PATCH",
      body: JSON.stringify({ eventId }),
    }
  );
  return body.assets ?? [];
}

export async function getPromoCopyForEvent(
  eventId: string
): Promise<PromoCopyRecord | null> {
  const body = await apiRequest<{ promoCopy: PromoCopyRecord | null }>(
    `/content/promo-copy/${encodeURIComponent(eventId)}`
  );
  return body.promoCopy ?? null;
}

export async function savePromoCopy(
  record: Omit<PromoCopyRecord, "updatedAt">
): Promise<PromoCopyRecord> {
  const body = await apiRequest<{ promoCopy: PromoCopyRecord }>(
    `/content/promo-copy/${encodeURIComponent(record.eventId)}`,
    {
      method: "PUT",
      body: JSON.stringify(record),
    }
  );
  return body.promoCopy;
}

export async function getContentIdeas(): Promise<ContentIdeaItem[]> {
  const body = await apiRequest<{ ideas: ContentIdeaItem[] }>("/content/ideas");
  return body.ideas ?? [];
}

export async function createContentIdea(input: {
  title: string;
  notes?: string;
  eventId?: string;
  status?: ContentIdeaItem["status"];
}): Promise<ContentIdeaItem> {
  const body = await apiRequest<{ idea: ContentIdeaItem }>("/content/ideas", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return body.idea;
}

export async function updateContentIdeaStatus(
  id: string,
  status: ContentIdeaItem["status"]
): Promise<ContentIdeaItem> {
  const body = await apiRequest<{ idea: ContentIdeaItem }>(
    `/content/ideas/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
  return body.idea;
}

export async function deleteContentIdea(id: string): Promise<void> {
  await apiRequest(`/content/ideas/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getOrganizationSettings(): Promise<OrganizationSettings | null> {
  const body = await apiRequest<{ settings: OrganizationSettings | null }>(
    "/content/settings"
  );
  return body.settings ?? null;
}

export async function updateOrganizationSettings(input: {
  name: string;
  timezone: string;
  contactEmail: string;
}): Promise<OrganizationSettings> {
  const body = await apiRequest<{ settings: OrganizationSettings }>(
    "/content/settings",
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
  return body.settings;
}

export function computeContentStats(posts: SocialPost[]) {
  const published = posts.filter((p) => p.status === "PUBLISHED");
  const scheduled = posts.filter((p) => p.status === "SCHEDULED").length;
  const drafts = posts.filter((p) => p.status === "DRAFT").length;
  const pendingApproval = posts.filter(
    (p) => p.status === "PENDING_APPROVAL"
  ).length;
  const failed = posts.filter((p) => p.status === "FAILED").length;

  const syncedPublished = published.filter((p) => p.metricsSynced);

  const totalReach = syncedPublished.reduce(
    (sum, p) => sum + p.engagement.reach,
    0
  );
  const totalInteractions = syncedPublished.reduce(
    (sum, p) =>
      sum + p.engagement.likes + p.engagement.comments + p.engagement.shares,
    0
  );
  const totalClicks = syncedPublished.reduce(
    (sum, p) => sum + p.engagement.clicks,
    0
  );
  const engagementRate =
    totalReach > 0
      ? ((totalInteractions / totalReach) * 100).toFixed(1)
      : "0.0";

  return {
    published: published.length,
    scheduled,
    drafts,
    pendingApproval,
    failed,
    syncedMetricsCount: syncedPublished.length,
    totalReach,
    totalInteractions,
    totalClicks,
    engagementRate,
  };
}

export type ContentPipelineCounts = Record<SocialPostStatus, number>;
