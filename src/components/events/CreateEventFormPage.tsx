"use client";

import { useRouter } from "next/navigation";

import AdminGuard from "@/components/auth/AdminGuard";
import EventForm from "@/components/events/EventForm";
import PageContainer from "@/components/common/PageContainer";

export default function CreateEventFormPage() {
  const router = useRouter();

  function handleSuccess() {
    router.push("/admin/events");
  }

  return (
    <AdminGuard>
      <PageContainer>
        <div className="mx-auto mb-8 max-w-3xl">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-5 text-sm font-medium text-muted transition hover:text-primary"
          >
            ← Back
          </button>

          <h1 className="text-3xl font-bold text-foreground">
            Create New Event
          </h1>

          <p className="mt-2 text-sm text-muted">
            Fill in the details below to create a new event.
          </p>
        </div>

        <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-7 shadow-sm sm:p-9">
          <EventForm onSuccess={handleSuccess} />
        </div>
      </PageContainer>
    </AdminGuard>
  );
}
