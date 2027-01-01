// Platform console API (SUPER_ADMIN only): organization verification and
// platform-wide account control.
import { apiDownload, apiRequest } from "./api";
import type { OrganizationProfile, VerificationDocument } from "./organization";
import type { OrganizationVerificationStatus, User, UserStatus } from "./types";

/** An organization as the review console sees it (same shape as the owner's view). */
export type PlatformOrganization = OrganizationProfile;

export type VerificationCounts = Record<OrganizationVerificationStatus, number>;

export type AuditEntry = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details: { from?: string; to?: string; note?: string | null; reason?: string | null };
  createdAt: string;
};

export type OrganizationReviewData = {
  organization: PlatformOrganization;
  admins: User[];
  documents: VerificationDocument[];
  history: AuditEntry[];
};

/** Status changes a super admin may make from each status (mirrors the API). */
export const VERIFICATION_MOVES: Record<
  OrganizationVerificationStatus,
  OrganizationVerificationStatus[]
> = {
  PENDING: ["VERIFIED", "REJECTED"],
  REJECTED: ["VERIFIED"],
  VERIFIED: ["SUSPENDED"],
  SUSPENDED: ["VERIFIED"],
};

/** Decisions that must include a reason for the organization. */
export const STATUSES_REQUIRING_NOTE: OrganizationVerificationStatus[] = [
  "REJECTED",
  "SUSPENDED",
];

export async function listOrganizations(filters: {
  status?: OrganizationVerificationStatus;
  search?: string;
} = {}): Promise<{ organizations: PlatformOrganization[]; counts: VerificationCounts }> {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  const query = params.toString();
  return apiRequest(`/platform/organizations${query ? `?${query}` : ""}`);
}

export async function getOrganizationReview(id: string): Promise<OrganizationReviewData> {
  return apiRequest(`/platform/organizations/${encodeURIComponent(id)}`);
}

export async function setOrganizationVerification(
  id: string,
  status: OrganizationVerificationStatus,
  note?: string
): Promise<PlatformOrganization> {
  const res = await apiRequest<{ organization: PlatformOrganization }>(
    `/platform/organizations/${encodeURIComponent(id)}/verification`,
    { method: "PATCH", body: JSON.stringify({ status, note }) }
  );
  return res.organization;
}

export async function setUserStatusAcrossPlatform(
  id: string,
  status: UserStatus,
  reason?: string
): Promise<User> {
  const res = await apiRequest<{ user: User }>(
    `/platform/users/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: JSON.stringify({ status, reason }) }
  );
  return res.user;
}

export async function downloadOrganizationDocument(
  organizationId: string,
  document: VerificationDocument
): Promise<void> {
  await apiDownload(
    `/platform/organizations/${encodeURIComponent(organizationId)}/documents/${encodeURIComponent(document.id)}/file`,
    document.originalName
  );
}
