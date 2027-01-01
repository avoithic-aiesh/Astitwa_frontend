import type { OrganizationVerificationStatus } from "@/lib/types";

export const VERIFICATION_LABELS: Record<OrganizationVerificationStatus, string> = {
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
  SUSPENDED: "Suspended",
};

const STYLES: Record<OrganizationVerificationStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-800",
  VERIFIED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  SUSPENDED: "border-border bg-background text-muted",
};

type Props = {
  status: OrganizationVerificationStatus;
};

export default function VerificationStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}
    >
      {VERIFICATION_LABELS[status]}
    </span>
  );
}
