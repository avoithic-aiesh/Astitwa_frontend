"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthContext";
import PageContainer from "@/components/common/PageContainer";
import LoadingState from "@/components/common/LoadingState";
import { NotificationsSegment } from "@/components/dashboard/segments/NotificationsSegment";

export default function UserNotificationsPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <PageContainer>
        <LoadingState message="Loading notifications..." />
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer>
        <div className="py-12 text-center">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Notifications
          </h1>
          <p className="mt-3 text-muted">
            Please log in to view your event invitations, RSVP updates, and reminders.
          </p>
          <Link
            href="/login?next=%2Fnotifications"
            className="mt-6 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            Log in
          </Link>
        </div>
      </PageContainer>
    );
  }

  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  return (
    <PageContainer>
      <div className="mb-6">
        <Link
          href="/my-events"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Back to My Events
        </Link>
      </div>
      <NotificationsSegment isAdminView={isAdmin} />
    </PageContainer>
  );
}
