"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";

import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import ApplicationDetails from "@/components/organization/ApplicationDetails";
import DocumentList from "@/components/organization/DocumentList";
import ReasonDialog from "@/components/common/ReasonDialog";
import VerificationStatusBadge, {
  VERIFICATION_LABELS,
} from "@/components/platform/VerificationStatusBadge";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  STATUSES_REQUIRING_NOTE,
  VERIFICATION_MOVES,
  downloadOrganizationDocument,
  getOrganizationReview,
  setOrganizationVerification,
  setUserStatusAcrossPlatform,
  type AuditEntry,
  type OrganizationReviewData,
} from "@/lib/platform";
import type { OrganizationVerificationStatus, User } from "@/lib/types";

type Props = { id: string };

// What each decision is called on its button, depending on where it starts.
function decisionLabel(
  from: OrganizationVerificationStatus,
  to: OrganizationVerificationStatus
): string {
  if (to === "VERIFIED") return from === "SUSPENDED" ? "Reinstate organization" : "Verify organization";
  if (to === "REJECTED") return "Reject";
  if (to === "SUSPENDED") return "Suspend organization";
  return VERIFICATION_LABELS[to];
}

const DIALOG_COPY: Partial<
  Record<OrganizationVerificationStatus, { title: string; description: string; confirm: string }>
> = {
  REJECTED: {
    title: "Reject verification",
    description:
      "The owner will see this reason and can fix the problem. The organization stays unable to publish events.",
    confirm: "Reject organization",
  },
  SUSPENDED: {
    title: "Suspend organization",
    description:
      "All of its events are hidden from the public and registrations stop until it is reinstated. The owner will see this reason.",
    confirm: "Suspend organization",
  },
};

type PendingDialog =
  | { kind: "organization"; status: OrganizationVerificationStatus }
  | { kind: "user"; user: User };

function historyText(entry: AuditEntry): string {
  if (entry.action === "ORGANIZATION_VERIFICATION_SUBMITTED") {
    return `${entry.actorName ?? "The owner"} submitted the application for review`;
  }
  const actor = entry.actorName ?? "A platform admin";
  const to = entry.details.to as OrganizationVerificationStatus | undefined;
  const label = to && to in VERIFICATION_LABELS ? VERIFICATION_LABELS[to] : entry.details.to;
  return `${actor} changed the status to ${label ?? "a new status"}`;
}

export default function OrganizationReview({ id }: Props) {
  const [data, setData] = useState<OrganizationReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<PendingDialog | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getOrganizationReview(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this organization.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function applyDecision(status: OrganizationVerificationStatus, note?: string) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const organization = await setOrganizationVerification(id, status, note);
      setNotice(`${organization.name} is now ${VERIFICATION_LABELS[status].toLowerCase()}.`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function applyUserStatus(user: User, status: User["status"], reason?: string) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      await setUserStatusAcrossPlatform(user.id, status, reason);
      setNotice(`${user.fullName} is now ${status === "ACTIVE" ? "active" : "suspended"}.`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  // Decisions without a reason run straight away; errors show in the alert.
  async function handleDecision(status: OrganizationVerificationStatus) {
    if (STATUSES_REQUIRING_NOTE.includes(status)) {
      setDialog({ kind: "organization", status });
      return;
    }
    try {
      await applyDecision(status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not save the decision.");
    }
  }

  async function handleReactivate(user: User) {
    try {
      await applyUserStatus(user, "ACTIVE");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not reactivate the account.");
    }
  }

  if (loading) return <LoadingState message="Loading organization..." />;
  if (error || !data) {
    return <ErrorState message={error ?? "Organization not found."} onRetry={() => void load()} />;
  }

  const { organization, admins, documents, history } = data;
  // A pending organization can be decided on only after it submits its application.
  const awaitingApplication =
    organization.verificationStatus === "PENDING" && !organization.submittedAt;
  const moves = awaitingApplication ? [] : VERIFICATION_MOVES[organization.verificationStatus];
  const dialogCopy =
    dialog?.kind === "organization"
      ? DIALOG_COPY[dialog.status]
      : dialog?.kind === "user"
        ? {
            title: `Suspend ${dialog.user.fullName}`,
            description:
              "They are signed out and cannot log in until reactivated. This applies across the whole platform.",
            confirm: "Suspend account",
          }
        : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/platform"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to organizations
      </Link>

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-primary">{organization.name}</h1>
          <VerificationStatusBadge status={organization.verificationStatus} />
        </div>
        <p className="text-sm text-muted">
          Registered {formatDate(organization.createdAt)}
          {organization.submittedAt && ` · Application submitted ${formatDateTime(organization.submittedAt)}`}
        </p>
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </p>
      )}

      <section
        aria-labelledby="decision-heading"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs"
      >
        <h2 id="decision-heading" className="text-lg font-semibold text-foreground">
          Verification decision
        </h2>
        {organization.verificationNote && (
          <div className="rounded-lg border border-border bg-background p-3 text-sm">
            <p className="font-semibold text-foreground">Reason given to the organization</p>
            <p className="mt-1 text-muted">{organization.verificationNote}</p>
          </div>
        )}
        {awaitingApplication && (
          <p className="rounded-lg border border-border bg-background p-3 text-sm text-muted">
            This organization has not submitted its verification application yet. You can decide once
            the owner submits their details and documents.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          {moves.map((to) => {
            const isPositive = to === "VERIFIED";
            return (
              <button
                key={to}
                type="button"
                disabled={busy}
                onClick={() => void handleDecision(to)}
                className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  isPositive
                    ? "bg-primary text-white hover:bg-primary-hover"
                    : "border border-red-300 text-red-700 hover:bg-red-50"
                }`}
              >
                {decisionLabel(organization.verificationStatus, to)}
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="details-heading"
        className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
      >
        <h2 id="details-heading" className="text-lg font-semibold text-foreground">
          Details
        </h2>
        <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Owner</dt>
            <dd className="font-medium text-foreground">
              {organization.owner
                ? `${organization.owner.fullName} (${organization.owner.email})`
                : "No owner on record"}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Events</dt>
            <dd className="font-medium text-foreground">
              {organization.eventCount} total, {organization.publishedEventCount} published
            </dd>
          </div>
          <div>
            <dt className="text-muted">Last reviewed</dt>
            <dd className="font-medium text-foreground">
              {organization.reviewedAt
                ? `${formatDateTime(organization.reviewedAt)} by ${organization.reviewerName ?? "a platform admin"}`
                : "Not reviewed yet"}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Workspace address</dt>
            <dd className="font-medium text-foreground">{organization.slug}</dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="application-heading"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs"
      >
        <h2 id="application-heading" className="text-lg font-semibold text-foreground">
          Verification application
        </h2>
        <ApplicationDetails application={organization.application} />
        <h3 className="text-base font-semibold text-foreground">Supporting documents</h3>
        <DocumentList
          documents={documents}
          onDownload={(document) => downloadOrganizationDocument(organization.id, document)}
          emptyMessage="No documents have been uploaded."
        />
      </section>

      <section
        aria-labelledby="admins-heading"
        className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
      >
        <h2 id="admins-heading" className="text-lg font-semibold text-foreground">
          Admin accounts
        </h2>
        {admins.length === 0 ? (
          <p className="mt-2 text-sm text-muted">This organization has no admin accounts.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {admins.map((admin) => (
              <li key={admin.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-foreground">
                    {admin.fullName}
                    {admin.isOwner && (
                      <span className="rounded-full bg-rose-soft px-2 py-0.5 text-xs font-semibold text-primary">
                        Owner
                      </span>
                    )}
                    {admin.status === "SUSPENDED" && (
                      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Suspended
                      </span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted">{admin.email}</p>
                </div>
                {admin.status === "ACTIVE" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDialog({ kind: "user", user: admin })}
                    className="min-h-11 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    Suspend<span className="sr-only"> {admin.fullName}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleReactivate(admin)}
                    className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold text-foreground transition hover:border-primary disabled:opacity-60"
                  >
                    Reactivate<span className="sr-only"> {admin.fullName}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="history-heading"
        className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
      >
        <h2 id="history-heading" className="text-lg font-semibold text-foreground">
          History
        </h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing recorded yet.</p>
        ) : (
          <ol className="mt-3 flex flex-col gap-3">
            {history.map((entry) => (
              <li key={entry.id} className="rounded-lg border border-border bg-background p-3 text-sm">
                <p className="font-medium text-foreground">{historyText(entry)}</p>
                <p className="text-xs text-muted">
                  <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                </p>
                {entry.details.note && <p className="mt-1 text-muted">“{entry.details.note}”</p>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <ReasonDialog
        open={dialog !== null}
        title={dialogCopy?.title ?? ""}
        description={dialogCopy?.description ?? ""}
        confirmLabel={dialogCopy?.confirm ?? "Confirm"}
        reasonLabel="Reason (shared with the account holder)"
        onClose={() => setDialog(null)}
        onConfirm={async (reason) => {
          if (dialog?.kind === "organization") await applyDecision(dialog.status, reason);
          else if (dialog?.kind === "user") await applyUserStatus(dialog.user, "SUSPENDED", reason);
        }}
      />
    </div>
  );
}
