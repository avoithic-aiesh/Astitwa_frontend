"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import LoadingState from "@/components/common/LoadingState";
import { ParticipantManagementSegment } from "@/components/dashboard/segments/ParticipantManagementSegment";

// AdminGuard is applied once in src/app/admin/layout.tsx for every admin route.
function RegistrationsContent() {
  const params = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 md:p-8 lg:p-10">
      <ParticipantManagementSegment initialEventId={params.id} />
    </div>
  );
}

export default function RegistrationsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <RegistrationsContent />
    </Suspense>
  );
}
