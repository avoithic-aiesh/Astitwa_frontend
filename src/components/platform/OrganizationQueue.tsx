"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Search } from "lucide-react";

import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import VerificationStatusBadge, {
  VERIFICATION_LABELS,
} from "@/components/platform/VerificationStatusBadge";
import { formatDate } from "@/lib/format";
import {
  listOrganizations,
  type PlatformOrganization,
  type VerificationCounts,
} from "@/lib/platform";
import type { OrganizationVerificationStatus } from "@/lib/types";

const FILTERS: OrganizationVerificationStatus[] = ["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"];

const EMPTY_MESSAGES: Record<OrganizationVerificationStatus, string> = {
  PENDING: "No organizations are waiting for review.",
  VERIFIED: "No verified organizations match.",
  REJECTED: "No rejected organizations match.",
  SUSPENDED: "No suspended organizations match.",
};

export default function OrganizationQueue() {
  const [status, setStatus] = useState<OrganizationVerificationStatus>("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [organizations, setOrganizations] = useState<PlatformOrganization[]>([]);
  const [counts, setCounts] = useState<VerificationCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listOrganizations({ status, search });
      setOrganizations(data.organizations);
      setCounts(data.counts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load organizations.");
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput);
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-primary">Organization verification</h1>
        <p className="mt-1 text-sm text-muted">
          Review organizations before their events can be published. Oldest requests are listed first.
        </p>
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:p-5">
        <div role="group" aria-label="Filter by verification status" className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const active = filter === status;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(filter)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-foreground hover:border-primary"
                }`}
              >
                {VERIFICATION_LABELS[filter]}
                {counts && (
                  <span
                    className={`rounded-full px-2 text-xs ${active ? "bg-white/20" : "bg-rose-soft text-primary"}`}
                  >
                    {counts[filter]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <form role="search" onSubmit={handleSearch} className="flex gap-2">
          <label htmlFor="organization-search" className="sr-only">
            Search by organization name or owner email
          </label>
          <input
            id="organization-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Organization name or owner email"
            maxLength={100}
            className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Search size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <span className="sr-only sm:hidden">Search</span>
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingState message="Loading organizations..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : organizations.length === 0 ? (
        <EmptyState title="Nothing here" message={EMPTY_MESSAGES[status]} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label={`${VERIFICATION_LABELS[status]} organizations`}>
          {organizations.map((organization) => (
            <li key={organization.id}>
              <article className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-semibold text-foreground">{organization.name}</h2>
                    <VerificationStatusBadge status={organization.verificationStatus} />
                    {organization.verificationStatus === "PENDING" && (
                      <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-border">
                        {organization.submittedAt
                          ? `Submitted ${formatDate(organization.submittedAt)}`
                          : "Application not submitted"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted">
                    {organization.owner
                      ? `${organization.owner.fullName} · ${organization.owner.email}`
                      : "No owner on record"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Registered {formatDate(organization.createdAt)} · {organization.adminCount}{" "}
                    {organization.adminCount === 1 ? "admin" : "admins"} · {organization.eventCount}{" "}
                    {organization.eventCount === 1 ? "event" : "events"}
                  </p>
                </div>
                <Link
                  href={`/platform/organizations/${organization.id}`}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-primary px-4 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
                >
                  Review<span className="sr-only"> {organization.name}</span>
                </Link>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
