"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import AdminGuard from "@/components/auth/AdminGuard";
import LoadingState from "@/components/common/LoadingState";
import { ParticipantManagementSegment } from "@/components/dashboard/segments/ParticipantManagementSegment";

function RegistrationsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  return (
    <AdminGuard>
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 md:p-8 lg:p-10">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[#78716C] transition hover:text-[#702832]"
        >
          ← Back to Events
        </button>

        <ParticipantManagementSegment initialEventId={params.id} />
      </div>
    </AdminGuard>
  );
}

export default function RegistrationsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <RegistrationsContent />
    </Suspense>
  );
}
