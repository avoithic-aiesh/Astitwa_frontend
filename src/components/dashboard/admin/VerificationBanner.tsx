"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";
import type { OrganizationVerificationStatus } from "@/lib/types";

const MESSAGES: Partial<
  Record<OrganizationVerificationStatus, { title: string; body: string }>
> = {
  PENDING: {
    title: "Your organization is awaiting verification",
    body: "You can prepare drafts, plan events and set up your team. Publishing unlocks once you submit your verification application and the Eventra team approves it.",
  },
  REJECTED: {
    title: "Verification was not approved",
    body: "Events cannot be published. See the reason from the Eventra team, fix your application and submit it again.",
  },
  SUSPENDED: {
    title: "Your organization is suspended",
    body: "Your events are hidden from the public and cannot be published. Check your notifications for details.",
  },
};

/** Explains why publishing is unavailable. Renders nothing for verified organizations. */
export default function VerificationBanner() {
  const { user } = useAuth();
  const status = user?.organizationVerificationStatus;
  const pathname = usePathname();
  const message = status ? MESSAGES[status] : undefined;
  if (!message) return null;
  const onVerificationPage = pathname === "/admin/verification";

  return (
    <div
      role="status"
      className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 sm:px-6"
    >
      <ShieldAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="text-sm">
        <p className="font-semibold">{message.title}</p>
        <p className="mt-0.5">{message.body}</p>
        {!onVerificationPage && (
          <Link
            href="/admin/verification"
            className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-2 hover:no-underline"
          >
            Go to verification
          </Link>
        )}
      </div>
    </div>
  );
}
