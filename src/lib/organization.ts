// The signed-in admin's own organization: its verification application and
// supporting documents. Only the owner can change them (the API enforces this).
import { apiDownload, apiRequest } from "./api";
import { ACCEPTED_FILE_ACCEPT, MAX_FILE_BYTES } from "./files";
import type { OrganizationVerificationStatus } from "./types";

export const ORGANIZATION_TYPES = [
  "COMPANY",
  "NGO",
  "EDUCATIONAL",
  "CLUB",
  "GOVERNMENT",
  "INDIVIDUAL",
  "OTHER",
] as const;
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export const ORGANIZATION_TYPE_LABELS: Record<OrganizationType, string> = {
  COMPANY: "Company",
  NGO: "NGO / non-profit",
  EDUCATIONAL: "School, college or university",
  CLUB: "Club or community group",
  GOVERNMENT: "Government body",
  INDIVIDUAL: "Individual organizer",
  OTHER: "Other",
};

export const DOCUMENT_TYPES = [
  "REGISTRATION_CERTIFICATE",
  "PAN_VAT_CERTIFICATE",
  "AUTHORIZATION_LETTER",
  "IDENTITY_DOCUMENT",
  "OTHER",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  REGISTRATION_CERTIFICATE: "Registration certificate",
  PAN_VAT_CERTIFICATE: "PAN / VAT certificate",
  AUTHORIZATION_LETTER: "Authorization letter",
  IDENTITY_DOCUMENT: "Identity document of the owner",
  OTHER: "Other supporting document",
};

/** Accepted upload formats and size (mirrors the API's checks). */
export const ACCEPTED_DOCUMENT_TYPES = ACCEPTED_FILE_ACCEPT;
export const MAX_DOCUMENT_BYTES = MAX_FILE_BYTES;
export const MAX_DOCUMENTS = 10;

export type OrganizationApplication = {
  organizationType: OrganizationType | null;
  registrationNumber: string | null;
  panNumber: string | null;
  contactPhone: string | null;
  address: string | null;
  website: string | null;
};

export type VerificationDocument = {
  id: string;
  organizationId: string;
  documentType: DocumentType;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByName: string | null;
  createdAt: string;
};

export type OrganizationProfile = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  verificationStatus: OrganizationVerificationStatus;
  verificationNote: string | null;
  reviewedAt: string | null;
  reviewerName: string | null;
  /** When the application was sent for review; null while it is a draft. */
  submittedAt: string | null;
  application: OrganizationApplication;
  owner: { id: string; fullName: string; email: string } | null;
  adminCount: number;
  eventCount: number;
  publishedEventCount: number;
};

export type OwnVerification = {
  organization: OrganizationProfile;
  documents: VerificationDocument[];
  /** True while the owner may still change the application. */
  editable: boolean;
  /** What is still needed before the application can be submitted. */
  missing: string[];
};

export async function getOwnVerification(): Promise<OwnVerification> {
  return apiRequest("/organization/verification");
}

export async function saveApplication(
  application: Partial<OrganizationApplication>
): Promise<OrganizationProfile> {
  const res = await apiRequest<{ organization: OrganizationProfile }>(
    "/organization/verification/application",
    { method: "PUT", body: JSON.stringify(application) }
  );
  return res.organization;
}

/** Sends the file's bytes as the request body; the API checks its real type. */
export async function uploadDocument(
  documentType: DocumentType,
  file: File
): Promise<VerificationDocument> {
  const res = await apiRequest<{ document: VerificationDocument }>(
    `/organization/verification/documents?type=${encodeURIComponent(documentType)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": encodeURIComponent(file.name),
      },
      body: file,
    }
  );
  return res.document;
}

export async function deleteDocument(documentId: string): Promise<void> {
  await apiRequest(`/organization/verification/documents/${encodeURIComponent(documentId)}`, {
    method: "DELETE",
  });
}

export async function downloadOwnDocument(document: VerificationDocument): Promise<void> {
  await apiDownload(
    `/organization/verification/documents/${encodeURIComponent(document.id)}/file`,
    document.originalName
  );
}

export async function submitApplication(): Promise<OrganizationProfile> {
  const res = await apiRequest<{ organization: OrganizationProfile }>(
    "/organization/verification/submit",
    { method: "POST" }
  );
  return res.organization;
}
